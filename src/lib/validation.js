// Strict, dependency-free request validation shared by the API routes.

export const MODES = ["meaning", "synonym", "antonym", "sentence"];
export const LEVELS = ["Mixed", "B1", "B2", "C1", "H1", "H2", "H3"];
const WORD_RE = /^[a-z][a-z'-]{1,29}$/;

const str = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max;
const strList = (v, maxItems, maxLen) =>
  Array.isArray(v) && v.length <= maxItems && v.every((s) => typeof s === "string" && s.length > 0 && s.length <= maxLen);

export const clip = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

export function validateEvaluateBody(body) {
  const language = body?.language === "hi" ? "hi" : body?.language === undefined || body?.language === "en" ? "en" : null;
  if (!language) return { ok: false, error: "A valid language is required." };
  const entries = body?.entries;
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 100)
    return { ok: false, error: "Between 1 and 100 answers are required." };
  const clean = [];
  for (const e of entries) {
    const ok =
      e && MODES.includes(e.mode) && WORD_RE.test(String(e.word || "").toLowerCase()) &&
      str(e.meaning, 250) && str(e.response, 500) && e.response.trim().length > 0 &&
      (e.mode !== "sentence" || str(e.scene, 250)) &&
      (e.synonyms === undefined || strList(e.synonyms, 12, 60)) &&
      (e.antonyms === undefined || strList(e.antonyms, 12, 60));
    if (!ok) return { ok: false, error: "One or more answers were malformed." };
    clean.push({
      mode: e.mode, language, word: e.word.toLowerCase(), meaning: clip(e.meaning, 250), scene: clip(e.scene || "", 250),
      response: clip(e.response, 500), synonyms: e.synonyms || [], antonyms: e.antonyms || [],
    });
  }
  return { ok: true, language, entries: clean };
}

export function validateWordsBody(body) {
  const mode = MODES.includes(body?.mode) ? body.mode : null;
  if (!mode) return { ok: false, error: "A valid mode is required." };
  const level = LEVELS.includes(body?.level) ? body.level : "Mixed";
  const exclude = (Array.isArray(body?.exclude) ? body.exclude : [])
    .filter((w) => typeof w === "string" && WORD_RE.test(w.toLowerCase()))
    .map((w) => w.toLowerCase()).slice(-300);
  return { ok: true, mode, level, exclude };
}

/** Validate and normalise one AI-generated word for a given mode; returns null if unusable. */
export function sanitizeGeneratedWord(item, mode, fallbackLevel) {
  const word = typeof item?.word === "string" ? item.word.trim().toLowerCase() : "";
  if (!WORD_RE.test(word)) return null;
  const list = (v) => [...new Set((Array.isArray(v) ? v : []).filter((s) => typeof s === "string")
    .map((s) => s.trim().toLowerCase()).filter((s) => /^[a-z][a-z' -]{1,29}$/.test(s) && s !== word))].slice(0, 5);
  const out = {
    word,
    level: ["B1", "B2", "C1"].includes(item.level) ? item.level : (fallbackLevel === "Mixed" ? "B2" : fallbackLevel),
    meaning: clip(item.meaning, 180), example: clip(item.example, 180), scene: clip(item.scene, 140),
    synonyms: list(item.synonyms), antonyms: list(item.antonyms),
  };
  if (!out.meaning) return null;
  const tokens = (s) => s.toLowerCase().split(/[^a-z]+/);
  if (mode === "synonym" && !out.synonyms.length) return null;
  if (mode === "antonym" && !out.antonyms.length) return null;
  if (mode === "sentence") {
    if (!out.scene || out.scene.includes("_") || tokens(out.scene).includes(word)) return null;
    if (!out.example || !tokens(out.example).includes(word)) return null;
  }
  return out;
}
