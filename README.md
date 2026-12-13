# LexiLoop

Focused vocabulary practice for B1–C1 learners. Timed sessions in three modes —
**Recall**, **Relations** (synonyms / antonyms) and **Context** (write a sentence for a real-world scene) —
with feedback on every answer, persistent progress, and light/dark themes.

Built with Next.js (App Router) and React. Zero runtime dependencies beyond Next/React. AI is optional:
the app remains usable without a Gemini key and clearly marks answers that cannot be verified.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
``

Requires Node.js 20.9 or newer. Get a free key at https://aistudio.google.com/apikey.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Node's built-in runner, no extra deps) |
| `npm run check` | Lint + tests + build (what CI runs) |

## Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables AI review of answers that need a second opinion. **Server-side only — never prefix with `NEXT_PUBLIC_`.** |
| `GEMINI_MODEL` | No | Model override (default `gemini-3.5-flash-lite`). |
| `RATE_LIMIT_PER_MINUTE` | No | Per-IP limit on AI endpoints (default `20`). |
| `GEMINI_API_BASE` | No | Override the Gemini endpoint (proxies / testing). |

`GET /api/health` returns `{ "status": "ok", "ai": true|false }` for uptime checks.

## How grading works

1. **Deterministic first.** Exact Recall answers, accepted synonyms/antonyms and obvious sentence failures (missing target word, too short) are graded locally with inflection and typo tolerance.
2. **AI second opinion.** Recall answers that differ from the target, plausible unlisted synonyms/antonyms, and plausible sentences are sent for contextual review when AI is configured.
3. **Honest fallback.** If AI is disabled or unreachable, uncertain answers are marked **Not verified** and excluded from accuracy — they are never silently passed or failed.

## Vocabulary

- 150 curated words with hand-written definitions, synonyms, antonyms and Context scenes (`src/lib/data/`): 50 each at B1, B2 and C1. Mode-specific pools are smaller where a word has no reviewed antonym or Context scene.
- Decks strictly prioritise unseen words, then missed/skipped words (most-missed first), then previously-correct words in oldest-seen order (`src/lib/deck.js`).
- The vocabulary bank is fixed and curated; no AI vocabulary-generation requests are made during play.
- The setup screen includes an expandable word-bank browser showing only the selected level (or all levels when Mixed is selected), filtered by practice type.
- Timed sessions cycle through the selected word pool until the timer ends. Skipped words do not affect score, but are prioritised for review in the next session.
- Results include a reference answer: the target word, other curated synonyms/antonyms, or a model sentence.
- If the review endpoint is unreachable, local grading is preserved, uncertain answers stay **Not verified**, and progress is still saved; AI review can be retried from the results screen.

## Project structure

```
src/app/            routes, layout, global styles, API routes (evaluate, health)
src/components/     App shell and screens (Setup, Play, Results, Progress)
src/hooks/          useMission — session state machine (timer, deck, review)
src/lib/            grading, deck, validation, storage, vocabulary, modes (UI copy)
src/lib/server/     Gemini client, request guard, rate limiter (server-only)
tests/              unit tests for pure logic
```

To rebrand copy (mode names, descriptions), edit `src/lib/modes.js`; design tokens are at the top of
`src/app/globals.css`.

## Security & privacy

- API key is sent in a request **header** and never reaches the browser.
- Same-origin check, body-size limits, strict input validation and per-IP rate limiting on every API route.
- Security headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- Learner answers are treated as untrusted data in the AI review prompt.
- Progress is stored only in the browser (`localStorage`); there is no account system or server database.
- Answers requiring an AI second opinion are sent to Google Gemini. Avoid entering personal or sensitive information as an answer.
- The in-memory rate limiter is per serverless instance. For strict global limits at scale, back
  `src/lib/server/ratelimit.js` with Upstash Redis or Vercel KV.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Vercel → **Add New → Project** → import the repo (framework auto-detects as Next.js).
3. Settings → Environment Variables: add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).
4. Deploy. Verify `https://<your-app>.vercel.app/api/health`.
