# baseline.py: the naive version. Sends the WHOLE knowledge base every time.
#
# This is the starter code from the assignment PDF. The only changes are:
#   1. call_llm() is filled in with the Groq API (the PDF left it empty).
#   2. load_dotenv() reads the API key from the .env file.
# Everything else (load_kb, SYSTEM_PROMPT, answer, __main__) is unchanged,
# because this file is the reference we compare the optimized version against.
#
# Run from the daily-brew/ folder:  python backend/baseline.py
import glob, time, json
import os

from dotenv import load_dotenv
from groq import Groq

load_dotenv()  # reads GROQ_API_KEY and LLM_MODEL from .env

MODEL = os.getenv("LLM_MODEL", "qwen/qwen3.8-27b")


def load_kb():
    text = ""
    for path in sorted(glob.glob("kb/*")):
        text += open(path, encoding="utf-8").read() + "\n"
    return text


SYSTEM_PROMPT = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you
are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
{kb}
"""


def call_llm(system, user):
    """Plug in your provider here (Claude, OpenAI, Gemini, Groq...).
    Must return: (answer_text, input_tokens, output_tokens).
    Most provider responses include token usage; use those numbers."""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key or api_key == "your_groq_api_key_here":
        raise RuntimeError("GROQ_API_KEY is missing. Copy .env.example to .env and add your key.")

    # max_retries: the SDK automatically retries rate-limit (429) and server errors.
    client = Groq(api_key=api_key, max_retries=3)
    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            temperature=0,   # same question -> (nearly) same answer, so runs are comparable
            max_tokens=500,  # safety cap; the same cap is used in optimized.py
        )
    except Exception as e:
        raise RuntimeError(f"LLM call failed: {e}") from e

    answer_text = response.choices[0].message.content
    # Real token counts reported by the API (not estimated)
    input_tokens = response.usage.prompt_tokens
    output_tokens = response.usage.completion_tokens
    return answer_text, input_tokens, output_tokens


def answer(question):
    kb = load_kb()
    start = time.time()
    text, tok_in, tok_out = call_llm(SYSTEM_PROMPT.format(kb=kb), question)
    return {"question": question, "answer": text,
            "input_tokens": tok_in, "output_tokens": tok_out,
            "latency_s": round(time.time() - start, 2)}


if __name__ == "__main__":
    questions = [q.strip() for q in open("eval/questions.txt", encoding="utf-8") if q.strip()]
    results = [answer(q) for q in questions]
    json.dump(results, open("results_baseline.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print("done:", len(results), "questions")
