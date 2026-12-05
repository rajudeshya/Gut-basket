# Daily Brew: take-home submission

- **Part B (mandatory): Brew Buddy.** Answers customer questions from a knowledge base. The baseline sends the whole
  knowledge base with every question. My version sends only the 3 most relevant entries.
- **Part A: product page.** A plain HTML/CSS/JS template whose content all comes from JSON, plus an offer banner that
  hides itself outside its dates.

---

## Run it in under 5 minutes

You need Python 3, Node (only for the front-end tests) and a free Groq API key (https://console.groq.com/keys).
Run everything from the `daily-brew/` folder.

```
python -m venv .venv
.venv\Scripts\activate                 # macOS/Linux: source .venv/bin/activate
python -m pip install -r backend/requirements.txt
copy .env.example .env                 # macOS/Linux: cp; then put your key in .env
```

Free checks (no API calls):

```
python backend/test_retrieval.py       # each of the 15 questions finds its expected KB entries -> 15/15
node frontend/test_script.js           # discount, banner dates, product allowlist, sign-in, cart, coupon -> 20/20
python backend/compare.py              # rebuilds eval/comparison.md from the saved results files
```

The website, with the Brew Buddy chat:

```
python backend/server.py               # http://localhost:8000/
```

The product page opens on a demo sign-in. Use **`demo` / `brew1234`** or **Continue as guest**. The check runs in the
browser, so this is a demo, not real security. Product pages: `/?product=classic` (default), `hazelnut`, `beans`,
`instant`. Home page: `/home.html`. With a working key the AI writes chat answers, and the key stays on the server.
Without one, the chat shows the 3 best-matching help notes (no AI call, 0 tokens). Don't open `index.html` directly
from disk: browsers block `fetch()` on `file://`.

Re-running the measurement makes 30 API calls (15 questions × 2 versions):

```
python backend/smoke_test.py           # 1 question: checks the key works
python backend/run_eval.py             # both versions, ~8 min (pauses for the free-plan 8,000 tokens/min limit)
python backend/compare.py
```

---

## Part B: results

Measured on 3 Dec 2026 with `python backend/run_eval.py`, then `python backend/compare.py`. Token counts are the API's
own `usage` numbers, read from `results_baseline.json` and `results_optimized.json`. Every answer is in
[eval/comparison.md](eval/comparison.md).

| Version | Avg input tokens | Avg output tokens | Cost per 1,000 questions | Avg latency (s) | Good answers (of 15) |
|---|---|---|---|---|---|
| Baseline | 1,477.4 | 56.7 | ₹135.25 ($1.41) | 0.55 | 15 |
| Mine | 222.6 | 43.9 | ₹33.97 ($0.35) | 0.47 | 15 |
| Change | **−84.9%** | −22.6% | **−74.9%** | −13.7% | same |

**Model:** Groq `qwen/qwen3.8-27b` for both versions, with the same 15 questions, `temperature=0` and `max_tokens=500`.
The first model tried, `llama-3.1-8b-instant`, had been retired by Groq. Groq lists Qwen as "Preview".

**Cost formula** (in `backend/compare.py`):

```
cost per question (USD)      = avg input tokens  × input price per 1M  / 1,000,000
                             + avg output tokens × output price per 1M / 1,000,000
cost per 1,000 questions (₹) = cost per question × 1,000 × USD→INR rate
```

**Prices:** $0.80 per 1M input tokens and $4.00 per 1M output tokens, Groq's listed price for `qwen/qwen3.8-27b`, checked
on 3 Dec 2026. 1 USD = ₹96, approximate (sources that day said about ₹95–96). All are set at the top of
`backend/compare.py`.

**How quality was scored:** each answer is marked good or bad against [eval/expected.md](eval/expected.md), which was
written before the runs. Marks are in [eval/grading.md](eval/grading.md). **The marks are the AI assistant's draft and I
have not yet confirmed them** (the "Checked by me" box is unticked).

**Known weak spots** (graded good, noted in `grading.md`):
- Q9, baseline: repeats an internal rule to the customer ("Never give medical advice.").
- Q12, mine: says "have your order number ready" instead of asking for it.
- Q13, mine: answers a Hinglish question in English.

**Limits of the measurement:**
- One run per version. The 0.08 s latency gap is small enough to change between runs.
- Latency covers the LLM call only. `run_eval.py` waits 15 s between questions outside the timer, so rate-limit
  retries don't count as latency. Both runs had 0 retries.
- 15 questions is a small sample.

### Why retrieval

The baseline's biggest cost is input: all 17 KB entries, as raw JSON, go into every prompt. Retrieval cuts exactly that
without changing the model, so quality should hold as long as the right entries are found. `backend/retrieval.py`,
with no libraries:

1. Lowercase the question and drop stopwords ("the", "how", "kya", "hai"…).
2. Add KB words from a small Hinglish and synonym map ("din" → "days", "fridge" → "refrigerated").
3. Score each entry by the question words it contains, weighted by rarity (`1 / entries containing the word`).
4. Send the top 3 as plain text lines. If nothing matches (the IPL question), send none.

---

## Part A: product page

- **JSON-driven template.** `frontend/index.html` holds the layout. `script.js` fills it from `frontend/data/<product>.json`:
  name, price, MRP, 3 benefits, ingredients, 3 serving steps, 4 FAQs and 3 reviews. All four products use the same
  template. `?product=` only accepts `classic`, `hazelnut`, `beans` and `instant` (the `PRODUCTS` allowlist).
- **Discount is computed:** `round((MRP − price) / MRP × 100)`, never typed in.
- **Offer banner:** reads `frontend/data/offer.json` (BREW15, 15% off). It shows only between `start_date` and `end_date`,
  both with the India timezone (`+05:30`). Add `?today=2027-01-05` to see it hide.

**Safe release of an offer change:**
1. Edit only `frontend/data/offer.json`: text, code, `discount_percent`, and dates with `+05:30`.
2. Run `node frontend/test_script.js` (banner date logic and coupon checks).
3. Preview with `?today=` set to a day before, during and after the offer.
4. Push to `main`. `.github/workflows/pages.yml` publishes `frontend/` to GitHub Pages. To roll back, revert the
   JSON change.

**Rest of the store** (beyond the PDF):
- Home page (`home.html`): pour-video intro, product range with Add to cart, offer band, "Cold brew in three steps", and
  a brewing guide.
- Demo sign-in (`login.html`) and guest mode.
- Cart: quantities, the BREW15 coupon while the offer is live, and delivery free from ₹499 or ₹49 below (kb-012,
  kb-014). "Place order" only clears the cart: no payment, nothing ships.
- Brew Buddy chat (`chat.js` → `backend/server.py`).
- Photo credits (`credits.html`). The photos are licensed stand-ins from Unsplash and Pexels.

The current pages were screenshot-checked by the AI at 375 px and 1440 px. The sign-in page was also checked at
1920×930, 1366×768 and 1280×720.

---

## Repo map

```
backend/   baseline.py      starter code from the PDF; only call_llm() filled in (Groq)
           retrieval.py     keyword + rarity scoring, top 3
           optimized.py     same prompt rules and call_llm(), only the retrieved entries
           run_eval.py      both versions over eval/questions.txt, paced for the rate limit
           compare.py       averages, cost formula, prices -> eval/comparison.md
           server.py        serves frontend/ and POST /api/chat (with KB fallback)
           smoke_test.py, test_retrieval.py, requirements.txt
kb/        knowledge.json   17 entries (kb-001..kb-005 come from the assignment)
eval/      questions.txt (15), expected.md, grading.md, comparison.md (generated)
frontend/  index.html + script.js + product.css    product template
           home.html + home.js + home.css + intro.js
           login.html + login.js + login.css, credits.html
           cart.js, chat.js, motion.js, motion-start.js, style.css (shared), test_script.js
           data/ (4 products + offer.json), img/ (+ credits.json), media/ (intro video)
results_baseline.json, results_optimized.json      raw measured results
ai-logs/   AI session transcripts (see ai-logs/README.md)
AI_NOTES.md, CLAUDE.md
```

---

## What I'd do next with another week

- **Bigger, repeated evaluation:** 50–100 real customer questions, several runs each, with averaged latency.
- **Better retrieval:** BM25 or embeddings, so new phrasings and Hinglish words work without a hand-made word map.
- **Skip the LLM for order-status questions:** a fixed "please share your order number" reply costs nothing.
- **An LLM judge** to mark answers, checked against my own marks.
- **Store:** real reviews and a real cart and checkout behind a backend.
