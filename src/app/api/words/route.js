import { json, guard, readJson } from "../../../lib/server/guard.js";
import { aiConfigured, generateJson } from "../../../lib/server/gemini.js";
import { validateWordsBody, sanitizeGeneratedWord } from "../../../lib/validation.js";
import { CURATED } from "../../../lib/vocabulary.js";

export const runtime = "nodejs";
export const maxDuration = 30;

const KNOWN = new Set(CURATED.map((w) => w.word));

const SYSTEM = `You write accurate vocabulary entries for English learners at CEFR B1–C1.
Use single-word headwords only: no proper nouns, abbreviations, slang or archaic words.
Meanings are one concise learner-friendly definition. Never repeat a word from the avoid list.`;

const MODE_BRIEF = {
  meaning: "Choose useful words with precise, unambiguous definitions.",
  synonym: "Choose words that have 3–4 genuinely interchangeable synonyms in the intended sense.",
  antonym: "Choose words that have 2–3 clear, teachable opposites in the intended sense.",
  sentence: 'Also give "scene": ONE short realistic situation (max 18 words) that does NOT contain the target word, and "example": a natural sentence that uses the target word in the same sense.',
};

const str = { type: "STRING" };
const list = { type: "ARRAY", items: str };
const SCHEMA = {
  type: "OBJECT",
  properties: {
    words: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { word: str, level: str, meaning: str, synonyms: list, antonyms: list, scene: str, example: str },
        required: ["word", "level", "meaning"],
      },
    },
  },
  required: ["words"],
};

export async function POST(req) {
  const blocked = guard(req, "words");
  if (blocked) return blocked;
  const parsed = await readJson(req, 16 * 1024);
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
  const v = validateWordsBody(parsed.body);
  if (!v.ok) return json({ error: v.error }, 400);

  // Vocabulary generation is an optional enhancement; the curated deck always works without it.
  if (!aiConfigured()) return json({ words: [], source: "unavailable" });

  const avoid = new Set([...KNOWN, ...v.exclude]);
  const difficulty = v.level === "Mixed" ? "a balanced mix of B1, B2 and C1" : v.level;
  try {
    const data = await generateJson({
      system: SYSTEM, schema: SCHEMA, temperature: 0.5, maxOutputTokens: 3000,
      prompt: `Create 10 varied entries. Difficulty: ${difficulty}. ${MODE_BRIEF[v.mode] || ""}\nAvoid these words: ${JSON.stringify([...avoid].slice(-450))}`,
    });
    const seen = new Set();
    const words = (Array.isArray(data?.words) ? data.words : [])
      .map((item) => sanitizeGeneratedWord(item, v.mode, v.level))
      .filter((w) => w && !avoid.has(w.word) && !seen.has(w.word) && seen.add(w.word))
      .slice(0, 8);
    return json({ words, source: "ai" });
  } catch {
    return json({ words: [], source: "unavailable" });
  }
}
