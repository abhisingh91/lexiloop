import { NextResponse } from "next/server";
import { rateLimit } from "./ratelimit.js";

export const json = (data, status = 200, headers = {}) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

const clientIp = (req) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";

/** Returns a Response when the request must be rejected, otherwise null. */
export function guard(req, bucket) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch { /* invalid origin */ }
    if (originHost !== host) return json({ error: "Cross-origin requests are not allowed." }, 403);
  }
  const limit = Number(process.env.RATE_LIMIT_PER_MINUTE) || 20;
  const retry = rateLimit(`${bucket}:${clientIp(req)}`, limit);
  if (retry) return json({ error: "Too many requests. Please wait a moment." }, 429, { "Retry-After": String(retry) });
  return null;
}

export async function readJson(req, maxBytes = 64 * 1024) {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > maxBytes) return { ok: false, status: 413, error: "Request too large." };
  const text = await req.text();
  if (text.length > maxBytes) return { ok: false, status: 413, error: "Request too large." };
  try { return { ok: true, body: JSON.parse(text) }; } catch { return { ok: false, status: 400, error: "Invalid JSON." }; }
}
