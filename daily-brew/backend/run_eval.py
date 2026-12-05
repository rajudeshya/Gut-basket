# run_eval.py: run the 15 questions through BOTH versions, with a pause between questions.
#
# Why not just run baseline.py and optimized.py? Groq's free plan allows 8,000 tokens
# per minute. The baseline sends about 1,500 tokens per question, so 15 questions in a row
# go over the limit. The SDK then waits and retries, and that waiting time would be
# counted as "latency", making the baseline look slower than it really is.
#
# This script calls the SAME answer() functions (no change to how either version works)
# and writes the SAME files, results_baseline.json and results_optimized.json.
# It just waits PAUSE_SECONDS between questions so the limit is never reached.
#
# Run from the daily-brew/ folder:  python backend/run_eval.py
# Then:                              python backend/compare.py
import json
import time

import baseline
import optimized

PAUSE_SECONDS = 15  # 4 questions per minute x ~1,550 tokens = ~6,200 tokens, under 8,000


def run(version_name, answer, output_file, questions):
    results = []
    for number, question in enumerate(questions, start=1):
        if number > 1:
            time.sleep(PAUSE_SECONDS)  # outside answer(), so it is not counted as latency
        result = answer(question)
        print(f"{version_name} {number}/{len(questions)}: "
              f"{result['input_tokens']} in, {result['output_tokens']} out, {result['latency_s']} s")
        results.append(result)
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print("saved", output_file)


if __name__ == "__main__":
    print("model:", baseline.MODEL)
    questions = [q.strip() for q in open("eval/questions.txt", encoding="utf-8") if q.strip()]
    run("baseline", baseline.answer, "results_baseline.json", questions)
    time.sleep(60)  # let the per-minute token limit reset before the second version
    run("optimized", optimized.answer, "results_optimized.json", questions)
