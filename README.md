# LexiLoop

Focused, AI-assisted vocabulary practice for B1–C1 learners. Timed sessions in three modes —
**Recall**, **Relations** (synonyms / antonyms) and **Context** (write a sentence for a real-world scene) —
with specific feedback on every answer, persistent progress, and light/dark themes.

Built with Next.js (App Router) and React. Zero runtime dependencies beyond Next/React. AI is optional:
the app is fully usable without a Gemini key and says so honestly when an answer cannot be verified.

## Quick start

```bash
npm install
cp .env.example .env.local     # add GEMINI_API_KEY (optional but recommended)
npm run dev                    # http://localhost:3000
```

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
| `GEMINI_API_KEY` | No | Enables AI review of sentences/relations and AI vocabulary expansion. **Server-side only — never prefix with `NEXT_PUBLIC_`.** |
| `GEMINI_MODEL` | No | Model override (default `gemini-3.5-flash-lite`). |
| `RATE_LIMIT_PER_MINUTE` | No | Per-IP limit on AI endpoints (default `20`). |
| `GEMINI_API_BASE` | No | Override the Gemini endpoint (proxies / testing). |

`GET /api/health` returns `{ "status": "ok", "ai": true|false }` for uptime checks.

## How grading works

1. **Deterministic first.** Recall answers, accepted synonyms/antonyms and obvious sentence failures
   (missing target word, too short) are graded locally and instantly, with inflection and typo tolerance.
2. **AI second opinion** only where a human tutor would be needed: sentences, and relation answers not in the
   curated list. Gemini returns schema-validated JSON (`correct`, `feedback`, optional `suggestion`).
3. **Honest fallback.** If AI is disabled or unreachable, those answers are marked **Not verified** and are
   excluded from accuracy — they are never silently passed or failed.

## Vocabulary

- 94 curated words with hand-written definitions, synonyms, antonyms and Context scenes
  (`src/lib/data/`). Unit tests guarantee no scene leaks its answer and every mode/level has a healthy pool.
- Decks surface unseen words first, then resurface words you missed (`src/lib/deck.js`).
- When a mode runs low on unseen words, extra words are generated in the **background** (never blocking play),
  strictly validated server-side, de-duplicated against the curated deck, and labelled "AI-generated" in the UI.

## Project structure

```
src/app/            routes, layout, global styles, API routes (evaluate, words, health)
src/components/     App shell and screens (Setup, Play, Results, Progress)
src/hooks/          useMission — session state machine (timer, deck, review)
src/lib/            grading, deck, validation, storage, vocabulary, modes (UI copy)
src/lib/server/     Gemini client, request guard, rate limiter (server-only)
tests/              unit tests for all pure logic
```

To rebrand copy (mode names, descriptions), edit `src/lib/modes.js`; design tokens are at the top of
`src/app/globals.css`.

## Security & privacy

- API key is sent in a request **header** (not the URL) and never reaches the browser.
- Same-origin check, body-size limits, strict input validation and per-IP rate limiting on every API route.
- Security headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- Learner answers are passed to the model as untrusted data with a defensive system prompt.
- Progress is stored only in the browser (`localStorage`); there is no account system or server database.
- The in-memory rate limiter is per serverless instance. For strict global limits at scale, back
  `src/lib/server/ratelimit.js` with Upstash Redis or Vercel KV.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Vercel → **Add New → Project** → import the repo (framework auto-detects as Next.js).
3. Settings → Environment Variables: add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).
4. Deploy. Verify `https://<your-app>.vercel.app/api/health`.
