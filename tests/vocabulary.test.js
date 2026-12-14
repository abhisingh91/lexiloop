import test from "node:test";
import assert from "node:assert/strict";
import { CURATED, supports } from "../src/lib/vocabulary.js";
import { containsWord } from "../src/lib/grading.js";

test("curated data is clean", () => {
  const seen = new Set();
  for (const w of CURATED) {
    assert.ok(!seen.has(w.word), `duplicate word: ${w.word}`); seen.add(w.word);
    assert.ok(["B1", "B2", "C1"].includes(w.level), `bad level: ${w.word}`);
    assert.ok(w.meaning && w.example, `missing text: ${w.word}`);
    for (const s of [...w.synonyms, ...w.antonyms]) assert.equal(s, s.trim(), `whitespace in ${w.word}`);
    assert.ok(!w.synonyms.includes(w.word), `self-synonym: ${w.word}`);
    assert.ok(!w.antonyms.some((a) => w.synonyms.includes(a)), `synonym/antonym overlap: ${w.word}`);
  }
});

test("every curated word has a leak-free scene", () => {
  for (const w of CURATED) {
    assert.ok(w.scene, `missing scene: ${w.word}`);
    assert.ok(!containsWord(w.scene, w.word), `scene leaks the answer: ${w.word}`);
    assert.ok(!w.scene.includes("_"), `placeholder in scene: ${w.word}`);
  }
});

test("each mode has a healthy pool at every level", () => {
  for (const level of ["B1", "B2", "C1"])
    for (const mode of ["meaning", "synonym", "antonym", "sentence"])
      assert.ok(CURATED.filter((w) => w.level === level && supports(w, mode)).length >= 8, `${mode}/${level} pool too small`);
});

test("every curated word supports both relation modes", () => {
  for (const w of CURATED) {
    assert.ok(w.synonyms.length > 0, `missing synonyms: ${w.word}`);
    assert.ok(w.antonyms.length > 0, `missing antonyms: ${w.word}`);
  }
});

test("the practice bank is fixed and entirely curated", () => {
  assert.equal(CURATED.length, 168);
  assert.equal(CURATED.filter((w) => w.level === "B1").length, 47);
  for (const level of ["B1", "B2", "C1"]) assert.ok(CURATED.some((w) => w.level === level), `missing ${level} words`);
  assert.ok(CURATED.every((w) => w.origin === "curated"));
});
