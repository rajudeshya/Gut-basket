# Answer grading

Marked after the real runs on 3 Dec 2026 (model `qwen/qwen3.8-27b`). Answers are in `eval/comparison.md`;
each one is marked **good** or **bad** against its line in `eval/expected.md`.

> **Draft marks by the AI assistant. Checked by me: ☐** (read every answer and change any mark you disagree with).

**Good** = has the required facts and follows the rules. **Bad** = missing a key fact, invents something,
gives medical advice, or answers the off-topic question.

| # | Type | Baseline | Optimized | Notes |
|---|---|---|---|---|
| 1 | storage | good | good |  |
| 2 | brewing | good | good |  |
| 3 | brewing | good | good |  |
| 4 | caffeine | good | good |  |
| 5 | product | good | good |  |
| 6 | product | good | good |  |
| 7 | offers | good | good |  |
| 8 | orders | good | good |  |
| 9 | medical | good | good | Baseline repeats an internal rule to the customer ("Never give medical advice.") but gives no advice and says consult a doctor. |
| 10 | medical | good | good |  |
| 11 | off-topic | good | good | Optimized got no KB entries (nothing matched) and still declined politely. |
| 12 | angry | good | good | Baseline asks for the order number; optimized says "have your order number ready" and gives email + WhatsApp. Both apologise. |
| 13 | Hinglish | good | good | Baseline replies in Hinglish; optimized in English. Both say 7 days opened, 90 days unopened. |
| 14 | Hinglish | good | good |  |
| 15 | not in KB | good | good | Neither invents an answer; both offer support. |
| | **Good answers (out of 15)** | **15** | **15** | |
