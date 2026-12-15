import { WORDS } from "./data/words.js";
import { HINDI_WORDS } from "./data/hindi.js";
import { ANTONYMS, SCENES } from "./data/extras.js";

export const LEVELS = ["B1", "B2", "C1"];
const clean = (list, word) =>
  [...new Set((list || []).map((s) => String(s).trim().toLowerCase()).filter((s) => s && s !== word))];

export const CURATED = WORDS.map((entry) => {
  const word = entry.word.toLowerCase();
  return {
    word, level: entry.level, meaning: entry.meaning,
    synonyms: clean(entry.synonyms, word), antonyms: clean(ANTONYMS[word], word),
    example: entry.example, scene: SCENES[word] || "", origin: "curated",
  };
});

export function supports(entry, mode) {
  switch (mode) {
    case "meaning": return Boolean(entry.meaning);
    case "synonym": return entry.synonyms?.length > 0;
    case "antonym": return entry.antonyms?.length > 0;
    case "sentence": return Boolean(entry.scene && entry.meaning);
    default: return false;
  }
}

export const HINDI_CURATED = HINDI_WORDS.map((entry) => ({
  ...entry, language: "hi", origin: "curated",
  synonyms: clean(entry.synonyms, entry.word), antonyms: clean(entry.antonyms, entry.word),
}));
export function mergeBank(language = "en") { return language === "hi" ? HINDI_CURATED : CURATED; }
