import { json } from "../../../lib/server/guard.js";
import { aiConfigured } from "../../../lib/server/gemini.js";

export const runtime = "nodejs";

// Safe to expose: reports whether AI is configured, never the key itself.
export function GET() {
  return json({ status: "ok", ai: aiConfigured() });
}
