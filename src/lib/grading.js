// Deterministic grading. Pure functions only (no I/O) so they are easy to test.
// Verdicts: "correct" | "incorrect" | "needs-review" (an AI second opinion is required).

export const normalize = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function forms(word, language = "en") {
  const w = normalize(word);
  const set = new Set([w]);
  if (language === "hi") return set;
  for (const form of [`${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`, `${w}ly`]) set.add(form);
  const last = w.slice(-1);
  if (w.endsWith("e")) { set.add(`${w.slice(0, -1)}ing`); set.add(`${w.slice(0, -1)}ably`); }
  if (w.endsWith("y")) { set.add(`${w.slice(0, -1)}ies`); set.add(`${w.slice(0, -1)}ied`); set.add(`${w.slice(0, -1)}ily`); }
  if (w.endsWith("le")) set.add(`${w.slice(0, -1)}y`);
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) { set.add(`${w}${last}ing`); set.add(`${w}${last}ed`); }
  return set;
}

export const containsWord = (text, word, language = "en") => {
  const wordForms = forms(word, language);
  return normalize(text).split(" ").some((token) => wordForms.has(token));
};

export function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

const result = (verdict, feedback) => ({ verdict, feedback });

/**
 * Grade a completed session when the review endpoint cannot be reached.
 * Deterministic answers retain their local verdict; anything needing judgement
 * stays unverified rather than being guessed.
 */
export function gradeOffline(entries) {
  return entries.filter((entry) => !entry.skipped).map((entry) => {
    const local = gradeLocal(entry);
    const unverified = local.verdict === "needs-review";
    return {
      verdict: unverified ? "unverified" : local.verdict,
      feedback: local.feedback || (unverified ? "The AI tutor could not check this one just now." : ""),
      suggestion: "",
      source: unverified ? "none" : "local",
    };
  });
}

export function gradeLocal(entry) {
  const answer = normalize(entry.response);
  const word = normalize(entry.word);
  const wordForms = forms(word, entry.language);

  if (!answer) return result("incorrect", "No answer was given.");

  if (entry.mode === "meaning") {
    const definitionTokens = new Set(normalize(entry.meaning).split(" "));
    if ([...forms(answer, entry.language)].some((form) => definitionTokens.has(form)))
      return result("incorrect", "Use the word being defined, not a word copied from the definition.");
    if (wordForms.has(answer)) return result("correct", "Correct word recalled.");
    if (entry.language !== "hi" && word.length >= 7 && editDistance(answer, word) <= 1)
      return result("correct", `Correct — mind the spelling: “${word}”.`);
    // A different word may still fit the definition; let the tutor assess it.
    return result("needs-review", "");
  }

  if (entry.mode === "synonym" || entry.mode === "antonym") {
    const isSyn = entry.mode === "synonym";
    const accepted = (isSyn ? entry.synonyms : entry.antonyms) || [];
    const opposite = (isSyn ? entry.antonyms : entry.synonyms) || [];
    if (wordForms.has(answer)) return result("incorrect", "That is the target word itself.");
    if (accepted.some((a) => forms(a, entry.language).has(answer))) return result("correct", `Valid ${isSyn ? "synonym" : "antonym"}.`);
    if (opposite.some((a) => forms(a, entry.language).has(answer)))
      return result("incorrect", `That is actually ${isSyn ? "an antonym" : "a synonym"}.`);
    return result("needs-review", "");
  }

  const tokens = answer.split(" ").filter(Boolean);
  if (!containsWord(answer, word, entry.language)) return result("incorrect", `Use “${word}” (or a form of it) in your sentence.`);
  if (tokens.length < (entry.language === "hi" ? 3 : 4)) return result("incorrect", entry.language === "hi" ? "Kam se kam 3 words ka natural Hinglish sentence likho." : "Write a complete sentence of at least four words.");
  if (answer === normalize(entry.scene)) return result("incorrect", "Write your own sentence, not the scene.");
  return result("needs-review", "");
}
