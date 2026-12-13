// Minimal, hardened Gemini client. Server-only: never import from a client component.
const ENDPOINT = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta/models";
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

export const aiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
export const aiModel = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export class AiError extends Error {
  constructor(message, status) { super(message); this.name = "AiError"; this.status = status; }
}

/**
 * Calls Gemini and returns parsed JSON. The API key travels in a header (never in the URL,
 * where it would leak into logs). Retries transient failures with backoff.
 */
export async function generateJson({ system, prompt, schema, temperature = 0.2, maxOutputTokens = 2048, timeoutMs = 15000 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("AI is not configured.", 503);
  const url = `${ENDPOINT}/${encodeURIComponent(aiModel())}:generateContent`;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json", responseSchema: schema },
  });

  let lastStatus = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST", body, signal: controller.signal, cache: "no-store",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      });
      lastStatus = res.status;
      if (res.ok) {
        const payload = await res.json();
        const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
        if (!text) throw new AiError("Empty AI response.", 502);
        try { return JSON.parse(text); } catch { throw new AiError("AI returned invalid JSON.", 502); }
      }
      if (!RETRYABLE.has(res.status)) break;
    } catch (err) {
      if (err instanceof AiError) throw err;
      lastStatus = err?.name === "AbortError" ? 504 : 502;
    } finally { clearTimeout(timer); }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
  console.error("[gemini] upstream failure, status", lastStatus);
  throw new AiError("AI service unavailable.", lastStatus || 502);
}
