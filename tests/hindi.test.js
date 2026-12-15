import test from "node:test";
import assert from "node:assert/strict";
import { HINDI_WORDS } from "../src/lib/data/hindi.js";
import { gradeLocal } from "../src/lib/grading.js";
import { validateEvaluateBody } from "../src/lib/validation.js";
import { applyResults, DEFAULT_STATE } from "../src/lib/storage.js";

test("Hindi bank contains 150 Roman-script words across H1-H3", () => {
  assert.equal(HINDI_WORDS.length, 150);
  for (const level of ["H1", "H2", "H3"])
    assert.equal(HINDI_WORDS.filter((entry) => entry.level === level).length, 50);
  assert.equal(new Set(HINDI_WORDS.map((entry) => entry.word)).size, 150);
  for (const entry of HINDI_WORDS) {
    assert.match(entry.word, /^[a-z][a-z'-]{1,29}$/);
    assert.ok(entry.meaning && entry.scene && Array.isArray(entry.synonyms) && Array.isArray(entry.antonyms));
    assert.doesNotMatch(JSON.stringify(entry), /[\u0900-\u097f]/);
  }
});

test("Hinglish local grading accepts curated alternatives and defers sentence judgement", () => {
  const base = { language: "hi", word: "khush", meaning: "Jiske mann mein khushi ho", scene: "Apne aaj ke mood ke baare mein batao.", synonyms: ["prasann"], antonyms: ["udaas"] };
  assert.equal(gradeLocal({ ...base, mode: "meaning", response: "khush" }).verdict, "correct");
  assert.equal(gradeLocal({ ...base, mode: "synonym", response: "prasann" }).verdict, "correct");
  assert.equal(gradeLocal({ ...base, mode: "sentence", response: "Main aaj bahut khush hoon." }).verdict, "needs-review");
  assert.equal(gradeLocal({ ...base, mode: "sentence", response: "Main khush hoon." }).verdict, "needs-review");
});

test("evaluation validation keeps Hindi language explicit and defaults old requests to English", () => {
  const entry = { mode: "meaning", word: "khush", meaning: "Jiske mann mein khushi ho", response: "khush" };
  assert.equal(validateEvaluateBody({ language: "hi", entries: [entry] }).language, "hi");
  assert.equal(validateEvaluateBody({ entries: [{ ...entry, word: "diligent", meaning: "hardworking", response: "diligent" }] }).language, "en");
  assert.equal(validateEvaluateBody({ language: "xx", entries: [entry] }).ok, false);
});

test("Hindi and English progress are stored under separate history keys", () => {
  const entry = { word: "khush", skipped: false };
  const result = [{ verdict: "correct" }];
  const hindi = applyResults(DEFAULT_STATE, { language: "hi", mode: "meaning", level: "H1", entries: [entry], results: result }, 1);
  assert.ok(hindi.history["hi:meaning"].khush);
  assert.equal(hindi.history.meaning, undefined);
  const english = applyResults(hindi, { language: "en", mode: "meaning", level: "B1", entries: [{ word: "diligent", skipped: false }], results: result }, 2);
  assert.ok(english.history.meaning.diligent);
  assert.ok(english.history["hi:meaning"].khush);
});
