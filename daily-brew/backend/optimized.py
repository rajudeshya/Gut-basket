# optimized.py: the cheaper Brew Buddy. Sends only the few relevant KB entries.
#
# What changed compared to baseline.py:
#   1. retrieval.py picks the top 3 relevant KB entries instead of sending all 17.
#   2. The entries are sent as plain text lines, not raw JSON (no brackets, quotes or ids).
#   3. The KB is loaded once at start-up, not re-read from disk for every question.
#
# What did NOT change (so the comparison is fair):
#   - the same call_llm() from baseline.py: same model, temperature=0, max_tokens=500
#   - the same rules in the system prompt
#   - the same 15 questions and the same result format (plus "retrieved_ids")
#
# Run from the daily-brew/ folder:  python backend/optimized.py
import json
import time

from baseline import call_llm, MODEL
from retrieval import load_entries, retrieve

# Same rules as baseline.py, word for word. Only the KB part is smaller.
SYSTEM_PROMPT = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you
are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
{kb}
"""

# When retrieval finds nothing, say so, so the model knows not to invent an answer.
NO_MATCH_TEXT = "(no relevant information)"

KB_ENTRIES = load_entries()  # loaded once, reused for every question


def format_entries(entries):
    """Turn the retrieved entries into short plain-text lines for the prompt."""
    if not entries:
        return NO_MATCH_TEXT
    return "\n".join("- " + entry["text"] for entry in entries)


def answer(question):
    entries = retrieve(question, KB_ENTRIES)
    system = SYSTEM_PROMPT.format(kb=format_entries(entries))
    start = time.time()
    text, tok_in, tok_out = call_llm(system, question)
    return {"question": question, "answer": text,
            "input_tokens": tok_in, "output_tokens": tok_out,
            "latency_s": round(time.time() - start, 2),
            "retrieved_ids": [entry["id"] for entry in entries]}


if __name__ == "__main__":
    print("model:", MODEL)
    questions = [q.strip() for q in open("eval/questions.txt", encoding="utf-8") if q.strip()]
    results = [answer(q) for q in questions]
    json.dump(results, open("results_optimized.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print("done:", len(results), "questions")
