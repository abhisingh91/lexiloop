import test from "node:test";
import assert from "node:assert/strict";
import { validateEvaluateBody, validateWordsBody, sanitizeGeneratedWord } from "../src/lib/validation.js";
import { rateLimit } from "../src/lib/server/ratelimit.js";

const entry = { mode: "sentence", word: "candid", meaning: "honest", scene: "A scene.", response: "He was candid.", synonyms: ["frank"], antonyms: [] };

test("evaluate body validation", () => {
  assert.ok(validateEvaluateBody({ entries: [entry] }).ok);
  assert.ok(!validateEvaluateBody({ entries: [] }).ok);
  assert.ok(!validateEvaluateBody({ entries: [{ ...entry, mode: "hack" }] }).ok);
  assert.ok(!validateEvaluateBody({ entries: [{ ...entry, response: "x".repeat(501) }] }).ok);
  assert.ok(!validateEvaluateBody({ entries: [{ ...entry, scene: undefined }] }).ok);
  assert.ok(!validateEvaluateBody({ entries: Array(101).fill(entry) }).ok);
});

test("words body validation", () => {
  assert.ok(!validateWordsBody({ mode: "nope" }).ok);
  const v = validateWordsBody({ mode: "meaning", level: "ZZ", exclude: ["ok", "BAD WORD!", 5] });
  assert.equal(v.level, "Mixed");
  assert.deepEqual(v.exclude, ["ok"]);
});

test("generated words are sanitised and checked for answer leaks", () => {
  const good = { word: "Zesty", level: "B2", meaning: "full of flavour", scene: "A chef tastes the sauce.", example: "A zesty sauce.", synonyms: ["tangy"] };
  assert.equal(sanitizeGeneratedWord(good, "sentence", "Mixed").word, "zesty");
  assert.equal(sanitizeGeneratedWord({ ...good, scene: "A zesty dish." }, "sentence", "Mixed"), null);
  assert.equal(sanitizeGeneratedWord({ ...good, synonyms: [] }, "synonym", "Mixed"), null);
  assert.equal(sanitizeGeneratedWord({ ...good, word: "two words" }, "meaning", "Mixed"), null);
});

test("rate limiter blocks after the limit and reports retry time", () => {
  const key = `t-${Math.random()}`;
  for (let i = 0; i < 3; i++) assert.equal(rateLimit(key, 3), 0);
  assert.ok(rateLimit(key, 3) > 0);
});
