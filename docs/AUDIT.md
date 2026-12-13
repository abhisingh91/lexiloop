# Audit & remediation log (v1 → v2)

## AI integration
| Problem in v1 | Fix in v2 |
| --- | --- |
| API key sent in the URL query string (leaks into logs/proxies) | Key sent via `x-goog-api-key` header only |
| If AI failed, any sentence containing the target word + 4 tokens was silently marked **correct** | Failed/unavailable AI → answer marked **Not verified**, excluded from accuracy; UI explains why |
| Free-text JSON parsing, results matched by array position | Gemini `responseSchema` + per-item ids; unknown/missing ids handled safely |
| No retry/backoff on review; single attempt with silent fallback | 3 attempts with backoff on 429/5xx, 15 s timeout per attempt |
| Feedback limited to ~10 words, no way to improve a bad sentence | Specific feedback + suggested rewrite for sentences |
| No rate limiting, no origin check, large bodies accepted | Per-IP limiter, same-origin check, 64 KB body cap, strict validation |
| Prompt injection possible via answers | Answers framed as untrusted data in a system instruction |

## Data
| Problem in v1 | Fix in v2 |
| --- | --- |
| Antonyms hard-coded inside the API route; duplicate keys (`hostile`, `optimistic`); typo `" lengthy"` | Antonyms moved to data layer, deduplicated, typo fixed, covered by tests |
| `/api/words` always returned the same first 12 curated words (never shuffled) | Server no longer serves curated words; client builds ordered decks |
| Context scenes derived by regex-replacing the word with `synonyms[0]` (awkward/incorrect text) | Hand-written scene for every word; test asserts no scene leaks its answer |
| Self-synonyms (e.g. `certain → certain`), duplicate word-bank merging, unbounded localStorage growth | Normalised at load, de-duplicated, bank capped at 400 |
| Mixed `sourceMode` tags and cooldown logic that could empty a deck | Capability-based filtering (`supports(entry, mode)`), unseen → missed → oldest ordering |
| AI-generated words blocked gameplay and were weakly validated | Background top-up only; strict server validation (no answer leaks, schema, length, dedupe) |

## Product & UX
- Progress was not persisted ("personal best this visit") → versioned local persistence, session history, accuracy, per-mode best.
- Added Skip, keyboard flow, live timer based on wall-clock (no drift in background tabs), retry on review failure. Skips are now queued as missed practice without affecting score.
- Deck priority is enforced as strict tiers (unseen → missed/skipped → previously-correct). Review-endpoint outages fall back to deterministic local grading, retain unverified status for uncertain answers, and still persist session progress.
- Replaced 7–9 px monospace microcopy and sci-fi jargon with accessible, readable typography (WCAG-minded contrast, focus rings, ARIA roles, reduced-motion).
- Single cohesive design system with light / dark / system themes, no external font requests.
- Error boundary and 404 page; `/api/health` for monitoring.

## Engineering
- Minified one-line components → modular, readable code; stale-closure and effect-loop bugs removed (`finishRound` ref effect, interval churn).
- 17 unit tests (grading, deck, validation, storage, vocabulary integrity, rate limiter); CI workflow runs lint + tests + build.
- `engines.node` of `26.x` (fragile on hosting) → `>=20.9.0`.
