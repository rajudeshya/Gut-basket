# smoke_test.py: send ONE question through the baseline to check the API setup.
# Prints the answer, real token counts and latency. Costs a fraction of a paisa.
#
# Run from the daily-brew/ folder:  python backend/smoke_test.py
import sys

from baseline import answer

question = sys.argv[1] if len(sys.argv) > 1 else "How long does the cold brew last after opening?"

try:
    result = answer(question)
except RuntimeError as e:
    print("FAILED:", e)
    sys.exit(1)

print("Question:     ", result["question"])
print("Answer:       ", result["answer"])
print("Input tokens: ", result["input_tokens"])
print("Output tokens:", result["output_tokens"])
print("Latency (s):  ", result["latency_s"])
