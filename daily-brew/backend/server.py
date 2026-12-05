# server.py: shows the website AND lets the website's chat box ask Brew Buddy.
#
# Why a server: the chat needs the Groq API key. If the browser called Groq
# directly, anyone could read the key in the page's code. Here the key stays in
# .env on this computer, and the browser only talks to this server.
#
# The chat uses the optimized Brew Buddy (optimized.py: top-3 retrieval), the
# same code that is measured in Part B. Only Python's standard library is used.
#
# Run from the daily-brew/ folder:  python backend/server.py
# Then open http://localhost:8000/
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from optimized import KB_ENTRIES, answer
from retrieval import retrieve

NOT_FOUND_ANSWER = ("I'm not sure about that one. Please contact our support team: "
                    "support@dailybrew.example or WhatsApp 90000 00000 (Mon to Sat, 9 AM to 7 PM).")

HOST = "127.0.0.1"           # this computer only: other devices on the network can't use it
PORT = 8000
MAX_QUESTION_LENGTH = 500    # characters; long messages cost more tokens
MAX_BODY_BYTES = 10_000


def answer_from_knowledge_base(question):
    """Backup answer without the AI: the help notes that best match the question,
    found with the same top-3 keyword retrieval that optimized.py uses
    (backend/test_retrieval.py checks it finds the right notes for all 15 questions).
    All 3 are shown, because the best match alone is sometimes not the right one.
    No AI call, so no tokens and no cost. Not used in the Part B measurements."""
    entries = retrieve(question, KB_ENTRIES)
    if entries:
        text = "Here's what our help notes say:\n" + "\n".join("• " + entry["text"] for entry in entries)
    else:
        text = NOT_FOUND_ANSWER
    return {
        "mode": "knowledge_base",
        "answer": text,
        "sources": [entry["id"] for entry in entries],
        "input_tokens": 0,
        "output_tokens": 0,
        "latency_s": 0,
    }


class Handler(SimpleHTTPRequestHandler):
    """GET: the website files from frontend/. POST /api/chat: ask Brew Buddy."""

    def do_POST(self):
        if self.path != "/api/chat":
            self.send_json(404, {"error": "Not found."})
            return

        # Only accept JSON. Browsers must ask permission before sending JSON from
        # another website, and this server never gives it, so other sites can't
        # use your API key through this chat.
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            self.send_json(415, {"error": "Send the question as JSON."})
            return

        try:
            length = int(self.headers.get("Content-Length", 0))
            if length > MAX_BODY_BYTES:
                raise ValueError("body too large")
            question = str(json.loads(self.rfile.read(length)).get("question", "")).strip()
        except (ValueError, AttributeError):
            self.send_json(400, {"error": 'Send JSON like {"question": "..."}.'})
            return

        if not question:
            self.send_json(400, {"error": "Type a question first."})
            return
        if len(question) > MAX_QUESTION_LENGTH:
            self.send_json(400, {"error": f"Please keep questions under {MAX_QUESTION_LENGTH} characters."})
            return

        try:
            result = answer(question)
        except RuntimeError as error:
            # The AI model can't be reached (no key, wrong key, no internet).
            # Answer straight from the knowledge base instead, so the chat still helps.
            print("Brew Buddy error:", error)  # the details stay in this terminal, not in the browser
            self.send_json(200, answer_from_knowledge_base(question))
            return

        self.send_json(200, {
            "mode": "ai",
            "answer": result["answer"],
            "sources": result["retrieved_ids"],      # which KB entries were sent to the model
            "input_tokens": result["input_tokens"],  # real counts from the API's usage field
            "output_tokens": result["output_tokens"],
            "latency_s": result["latency_s"],
        })

    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    handler = partial(Handler, directory="frontend")
    server = ThreadingHTTPServer((HOST, PORT), handler)
    print(f"Daily Brew is running at http://localhost:{PORT}/  (press Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
