import { WORDS } from "./data/words.js";
import { ANTONYMS, SCENES } from "./data/extras.js";

export const LEVELS = ["B1", "B2", "C1"];

const clean = (list, word) =>
  [...new Set((list || []).map((s) => String(s).trim().toLowerCase()).filter((s) => s && s !== word))];

/** Curated, normalised vocabulary with antonyms and scenes merged in. */
export const CURATED = WORDS.map((entry) => {
  const word = entry.word.toLowerCase();
  return {
    word,
    level: entry.level,
    meaning: entry.meaning,
    synonyms: clean(entry.synonyms, word),
    antonyms: clean(ANTONYMS[word], word),
    example: entry.example,
    scene: SCENES[word] || "",
    origin: "curated",
  };
});

/** Which practice modes can use this entry? */
export function supports(entry, mode) {
  switch (mode) {
    case "meaning": return Boolean(entry.meaning);
    case "synonym": return entry.synonyms?.length > 0;
    case "antonym": return entry.antonyms?.length > 0;
    case "sentence": return Boolean(entry.scene && entry.meaning);
    default: return false;
  }
}

/** Merge curated words with generated ones; curated always wins on conflict. */
export function mergeBank(generated = []) {
  const map = new Map(CURATED.map((w) => [w.word, w]));
  for (const g of generated) {
    if (!g?.word || map.has(g.word)) continue;
    map.set(g.word, { synonyms: [], antonyms: [], scene: "", example: "", ...g, origin: "ai" });
  }
  return [...map.values()];
}
