import test from "node:test";
import assert from "node:assert/strict";
import { gradeLocal, forms, containsWord } from "../src/lib/grading.js";

const base = { word: "diligent", meaning: "hardworking", scene: "A student revises every evening.", synonyms: ["hardworking"], antonyms: ["lazy"] };

test("meaning: exact and near-miss spelling are locally accepted; other answers require review", () => {
  assert.equal(gradeLocal({ ...base, mode: "meaning", response: "Diligent" }).verdict, "correct");
  assert.equal(gradeLocal({ ...base, mode: "meaning", response: "dilligent" }).verdict, "correct");
  assert.equal(gradeLocal({ ...base, mode: "meaning", response: "lazy" }).verdict, "needs-review");
  assert.equal(gradeLocal({ ...base, mode: "meaning", response: "assiduous" }).verdict, "needs-review");
});

test("relations: accepted, wrong-direction and unknown answers", () => {
  assert.equal(gradeLocal({ ...base, mode: "synonym", response: "hardworking" }).verdict, "correct");
  assert.equal(gradeLocal({ ...base, mode: "synonym", response: "lazy" }).verdict, "incorrect");
  assert.equal(gradeLocal({ ...base, mode: "synonym", response: "diligent" }).verdict, "incorrect");
  assert.equal(gradeLocal({ ...base, mode: "synonym", response: "assiduous" }).verdict, "needs-review");
});

test("sentence: never auto-passes; requires AI for plausible sentences", () => {
  assert.equal(gradeLocal({ ...base, mode: "sentence", response: "She is a diligent student who studies daily." }).verdict, "needs-review");
  assert.equal(gradeLocal({ ...base, mode: "sentence", response: "She studies daily." }).verdict, "incorrect");
  assert.equal(gradeLocal({ ...base, mode: "sentence", response: "Diligent." }).verdict, "incorrect");
});

test("inflection helpers", () => {
  assert.ok(forms("carry").has("carries"));
  assert.ok(forms("plan").has("planning"));
  assert.ok(forms("create").has("creating"));
  assert.ok(containsWord("They worked meticulously.", "meticulous"));
  assert.ok(!containsWord("They were careful.", "meticulous"));
  assert.ok(containsWord("The reports were maintained well.", "maintain"));
});
