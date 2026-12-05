# CLAUDE.md: Daily Brew

Context for AI coding tools working in this repo.

## Overview
Take-home assignment for a fictional D2C coffee brand, "Daily Brew".
- **Part B (mandatory): Brew Buddy.** Make the assistant cheaper than the baseline, and prove it with measured numbers.
- **Part A:** a JSON-driven product page template with a date-based offer banner.
- **Extras:** home page, demo sign-in, cart with the BREW15 coupon, Brew Buddy chat on the site, photo credits page.

Keep code simple, readable and well named: plain functions, no clever tricks.

## Stack
- Python 3 in `.venv`. Dependencies: `groq`, `python-dotenv` (`backend/requirements.txt`). The web server is the standard
  library's `http.server`.
- LLM: Groq. The model comes from `LLM_MODEL` in `.env` (`qwen/qwen3.8-27b`, also the default in `baseline.py`).
  The key is `GROQ_API_KEY` in `.env`.
- Front end: plain HTML, CSS and vanilla JS. No framework, no build step. Node is used only for `frontend/test_script.js`.
- Hosting: `.github/workflows/pages.yml` publishes `frontend/` to GitHub Pages on every push to `main`. The chat
  cannot work there, because it needs `server.py`.

## Commands
Run everything from `daily-brew/`, since paths like `kb/*` are relative to it. Always use the venv's Python:
`python -m pip`, never plain `pip`.
```
python -m venv .venv
.venv\Scripts\activate                     # macOS/Linux: source .venv/bin/activate
python -m pip install -r backend/requirements.txt
copy .env.example .env                     # then add the key
```
Free (no API calls):
```
python backend/test_retrieval.py           # 15/15 questions retrieve their expected KB ids
node frontend/test_script.js               # 20/20
python backend/retrieval.py                # prints retrieved ids per question
python backend/compare.py                  # rebuilds eval/comparison.md from results_*.json
```
Paid (API calls; ask first):
```
python backend/smoke_test.py               # 1 call
python backend/run_eval.py                 # 30 calls, ~8 min; overwrites results_*.json
python backend/server.py                   # http://localhost:8000/; each chat message is 1 call when the key works
```

## Architecture
- `backend/baseline.py`: starter code from the PDF. `load_kb()` reads every file in `kb/`, so all 17 entries are sent as
  raw JSON with each question. Only `call_llm()` (Groq, `temperature=0`, `max_tokens=500`) and `load_dotenv()` were added.
- `backend/retrieval.py`: stopwords, `SYNONYMS` (Hinglish and English), a simple stemmer, and scoring of
  `1 / (entries containing the word)` per matching word. `TOP_K = 3`. Returns `[]` when nothing matches.
- `backend/optimized.py`: the same `SYSTEM_PROMPT` rules and `call_llm()` as the baseline. It sends only the retrieved
  entries as `- text` lines (or `(no relevant information)`), loads the KB once, and adds `retrieved_ids`.
- `backend/run_eval.py`: runs both versions over `eval/questions.txt`, with 15 s between questions (outside the timer)
  and 60 s between versions. Writes `results_baseline.json` and `results_optimized.json`.
- `backend/compare.py`: holds the prices at the top (USD per 1M tokens, `USD_TO_INR`, date checked), computes averages
  and cost, and writes `eval/comparison.md`.
- `backend/server.py`: binds to `127.0.0.1:8000` and serves `frontend/`. `POST /api/chat` takes JSON only, at most 500
  characters, and calls `optimized.answer()`. On a `RuntimeError` (no key, bad key, offline) it returns the top-3 KB
  notes instead, with 0 tokens.
- `frontend/`:
  - Product template: `index.html` + `script.js` + `product.css`. `?product=` must be in `PRODUCTS`, and `?today=`
    overrides the date for the banner.
  - Home page: `home.html` + `home.js` + `home.css` + `intro.js`. Sign-in: `login.html` + `login.js` + `login.css`.
    Also `credits.html`.
  - Shared: `style.css`, `cart.js`, `chat.js`, `motion.js`, `motion-start.js`.
  - Data: `data/*.json` (`classic`, `hazelnut`, `beans`, `instant`, `offer`), `img/` with `credits.json`, and `media/`
    (intro video).
- `kb/knowledge.json`: 17 entries. `eval/` holds `questions.txt` (15), `expected.md`, `grading.md` and `comparison.md`.

## Invariants
- Do not change the meaning of kb-001..kb-005. Do not change `baseline.py` logic; only `call_llm()` is ours.
- Baseline and optimized use the same model, the same 15 questions, the same prompt rules, `temperature=0` and
  `max_tokens=500`.
- Token counts come from the API's `usage` field, never estimated. Latency covers the LLM call only.
- Prices and the exchange rate live only in `compare.py`, with the date they were checked.
- Offer dates in `offer.json` carry `+05:30`, and the banner shows from `start_date` to `end_date` inclusive.
- The discount is always computed from price and MRP, never stored.
- The API key stays server-side. The browser talks only to `server.py`.

## Front-end standards
- Vanilla HTML/CSS/JS, no framework, no build step. Page content comes from `data/*.json`, not hard-coded markup.
- The `hidden` attribute always wins (`[hidden] { display: none !important; }`, `style.css:86`). Show and hide with
  `hidden`, not with competing `display` rules.
- Respect `prefers-reduced-motion`, as `style.css` and `motion-start.js` already do. The intro never plays with reduced
  motion.
- Every photo or video gets an entry in `img/credits.json` and `credits.html`.
- Design and motion skills, installed at user level (`~/.claude/skills/`, not in this repo): `impeccable`,
  `emil-design-eng`, `animate`, `review-animations`, `animation-performance`. Use them for UI and motion work. The logs
  show them installed on 5 Dec, but not yet used.

## Workflow skills
- Plan before building: `superpowers:brainstorming` (used when planning the main build, 2 Dec).
- Large UI work: `design-taste-frontend` (used for the 5 Dec redesign). Its finish gate was closed on the user's
  decision, keeping the scroll motion the brief asked for. Its output folder `frontend/.taste-skill/` is git-ignored.
- Browser checks: `anthropic-skills:chrome-browser` (used 5 Dec), or headless screenshots.

## Definition of done
- `python backend/test_retrieval.py` prints 15/15 and `node frontend/test_script.js` prints 20/20.
- UI changes: screenshots checked at 375 px and 1440 px, with no horizontal overflow.
- Any number in a doc matches the output of `python backend/compare.py` or the `results_*.json` files.
- README, CLAUDE.md and the repo map are updated when files or commands change.
- No secrets in the diff.

## Never
- Never run `run_eval.py`, `smoke_test.py` or chat requests (paid API calls) without asking.
- Never invent or edit results, token counts, latency or costs. If something wasn't run, say so.
- Never edit `results_*.json` by hand. Never record a grade as the user's own unless they confirmed it.
- Never print, log or commit `.env` or any API key.
- Never add frameworks, vector DBs, or classes where a function will do.
