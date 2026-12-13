// Best-effort sliding-window limiter. On serverless each instance has its own memory, so this
// blunts abuse but is not a hard guarantee — swap for Upstash/Vercel KV for strict limits (see README).
const hits = new Map();
export function rateLimit(key, limit, windowMs = 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) { hits.set(key, recent); return Math.ceil((windowMs - (now - recent[0])) / 1000); }
  recent.push(now); hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return 0;
}
