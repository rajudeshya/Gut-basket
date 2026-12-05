# AI notes

I built this with Claude Code. Below are three places where it got something wrong, and one decision I made
against its advice. Every item cites a transcript in [ai-logs/](ai-logs/) (file:line).

All three mistakes were caught by the AI itself, during its own checks, not by me.

## Three AI mistakes

### 1. Retrieval: common words beat the right entry
- **What went wrong:** the first `retrieval.py` scored +1 per matching word and +2 per topic match. Common
  words such as "brew" appear in many entries, so for 3 of the 15 questions the needed entry dropped out of
  the top 3. One was the pregnancy question, which lost kb-003 ("consult your doctor").
- **Caught by:** the AI. Before any API call it printed the retrieved ids for all 15 questions and compared
  them with `eval/expected.md`.
  [2026-12-02-session-4392ef02.md:58-63](ai-logs/2026-12-02-session-4392ef02.md)
- **Fix:** each word is weighted by rarity, `1 / (number of entries containing it)`, and the topic bonus is
  gone (`score_entry` in `backend/retrieval.py`). The AI then wrote `backend/test_retrieval.py` to lock this
  in. It passes 15/15 today. The test came after the fix, so it did not catch the bug.

### 2. A regex edit broke `compare.py`
- **What went wrong:** the Change column would have printed `--5%` if the optimized version was ever slower.
  While fixing that, the AI used a regex replace that also stripped the opening quote from f-strings, and the
  script stopped running.
- **Caught by:** the AI, which ran `compare.py` on fake result files in a scratch folder before any real run.
  [2026-12-02-session-4392ef02.md:79-85](ai-logs/2026-12-02-session-4392ef02.md)
- **Fix:** the quotes were restored, and a single `change(old, new)` helper now formats the signed percentage
  (`backend/compare.py:59`).

### 3. A CSS `display` rule overrode the `hidden` attribute
- **What went wrong:** in the 5 Dec redesign, the AI's CSS gave the "Pour again" button a `display` value.
  That beat the `hidden` attribute `script.js` sets, so the button showed on the beans and instant pages,
  where it has no use.
- **Caught by:** the AI, reviewing its own 390 px screenshots of the beans page.
  [2026-12-05-session-b6f929dc.md:346-353](ai-logs/2026-12-05-session-b6f929dc.md)
- **Fix:** one global rule, `[hidden] { display: none !important; }` (`frontend/style.css:86`), so every
  element shown or hidden by script behaves the same way. The button was removed later in the next redesign
  ([2026-12-05-session-72e971f3.md:83](ai-logs/2026-12-05-session-72e971f3.md)). The rule stays.

## One decision I made against the AI

**Website chatbot.** I asked whether to add a chatbot. The AI advised against a chat box on the website:

> "Yes, you can add one, but the assignment doesn't ask for it and won't give you marks for it. …
> **Why I wouldn't build a chat box on the website:** **Your API key would be exposed.** …"

It suggested a roughly 20-line terminal chat (`backend/chat.py`) instead.
[2026-12-02-session-4392ef02.md:1194-1211](ai-logs/2026-12-02-session-4392ef02.md)

Later in the same session I asked for it anyway:

> "also add chatbot in the website"
> [2026-12-02-session-4392ef02.md:1755](ai-logs/2026-12-02-session-4392ef02.md)

**Result:** `backend/server.py` (Python standard library only) serves the site and handles `POST /api/chat`,
so the key never reaches the browser. It reuses `optimized.answer()`, the same code measured in Part B. I then
asked "in chatbot use databse to add answer" (line 2014), which added a fallback: with no working key, the
chat shows the top 3 matching knowledge-base notes, with no AI call and 0 tokens.

**Why:** _TODO (mine to write; my reasons aren't in the logs)._
