import test from "node:test";
import assert from "node:assert/strict";
import { CURATED, supports, mergeBank } from "../src/lib/vocabulary.js";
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

test("mergeBank never overrides curated words", () => {
  const merged = mergeBank([{ word: "candid", meaning: "WRONG" }, { word: "zesty", meaning: "full of flavour", level: "B2" }]);
  assert.equal(merged.find((w) => w.word === "candid").meaning, CURATED.find((w) => w.word === "candid").meaning);
  assert.equal(merged.find((w) => w.word === "zesty").origin, "ai");
});
