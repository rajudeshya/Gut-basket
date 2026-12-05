# AI session logs

The Claude Code sessions that built this project, in chronological order. Personal preparation (interview notes,
the video script, run guides) is left out; see "How these were produced".

| File | Date | Summary |
|---|---|---|
| [2026-12-01-session-89b012ba.md](2026-12-01-session-89b012ba.md) | 1 Dec | Pasted my requirements prompt with the assignment PDF. The AI started the analysis, and I interrupted it before any code. |
| [2026-12-01-session-29fe0392.md](2026-12-01-session-29fe0392.md) | 1 Dec | Second requirements prompt. The AI set up the project skeleton (KB, `.env.example`, `baseline.py` with `call_llm`, `smoke_test.py`, CLAUDE.md). |
| [2026-12-02-session-0f5ae608.md](2026-12-02-session-0f5ae608.md) | 2 Dec | Running the code and setting up the Groq key; the smoke test kept failing on a missing or invalid key. |
| [2026-12-02-session-4392ef02.md](2026-12-02-session-4392ef02.md) | 2–5 Dec | Main build: retrieval, `optimized.py`, `compare.py`, the product page, sign-in, cart, website chat with KB fallback, the measured runs on 3 Dec, and grading drafts. Context was compacted twice. |
| [2026-12-05-session-b6f929dc.md](2026-12-05-session-b6f929dc.md) | 5 Dec | Installed the Taste, Impeccable and Emil Kowalski skills, then redesigned the site with `design-taste-frontend`. The finish gate was closed on my call to keep the scroll motion. Context was compacted once. |
| [2026-12-05-session-72e971f3.md](2026-12-05-session-72e971f3.md) | 5 Dec | Second redesign: new photos, pour-video intro, Opus orchestrating Sonnet agents, Chrome journey test. Then moved working docs out of the repo. |

## How these were produced
- Source: Claude Code's raw `.jsonl` session files from `~/.claude/projects/` (two project folders: the project was under
  OneDrive until 2–5 Dec, then under `D:\Gut basket` on 5 Dec).
- Converted by a script. User and assistant text is verbatim, typos included. Each tool call is one line,
  `` - `ToolName`: description ``.
- Left out: tool output, images and PDFs (marked `[image omitted]` / `[document omitted]`), `<system-reminder>`,
  IDE-context and background-task notification blocks, `isMeta` entries, sub-agent (sidechain) transcripts, AI
  "thinking" blocks, and the automatic summaries written when context was compacted (marked in place).
- Redacted: `gsk_…`, `sk-…` and `AIza…` keys, and values after `*_API_KEY=` and `FLASK_SECRET_KEY=`. A final grep found
  no keys or email addresses.
- Left out, as personal preparation rather than project work:
  - two whole sessions (1 Dec) that only wrote run and architecture notes and converted notes to PDF; none of
    those files are in the repo;
  - single exchanges inside sessions 29fe0392 and 4392ef02 about interview questions, presenting, and the video
    script. Each is replaced by an `_[Omitted: …]_` marker, so nothing is cut silently.
- Not included: the session that produced these files (still in progress when they were generated).
