import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STATE, applyResults, mergeGenerated } from "../src/lib/storage.js";

const entries = [
  { word: "candid", skipped: false }, { word: "lucid", skipped: true },
  { word: "novel", skipped: false }, { word: "vivid", skipped: false },
];
const results = [{ verdict: "correct" }, { verdict: "incorrect" }, { verdict: "unverified" }];

test("applyResults records history, session and best score immutably", () => {
  const next = applyResults(DEFAULT_STATE, { mode: "meaning", level: "B2", entries, results }, 1000);
  assert.deepEqual(DEFAULT_STATE.sessions, []);
  assert.equal(next.history.meaning.candid.missed, 0);
  assert.equal(next.history.meaning.novel.missed, 1);
  assert.equal(next.history.meaning.lucid.seen, 1); // skipped words still count as seen
  assert.equal(next.history.meaning.vivid.missed, 0); // unverified is never penalised
  assert.deepEqual(next.sessions[0], { ts: 1000, mode: "meaning", level: "B2", correct: 1, verified: 2, answered: 3, score: 10 });
  assert.equal(next.best.meaning, 10);
});

test("mergeGenerated de-duplicates and caps the bank", () => {
  const a = mergeGenerated(DEFAULT_STATE, [{ word: "zesty" }, { word: "zesty" }]);
  assert.equal(a.bank.length, 1);
  assert.equal(mergeGenerated(a, [{ word: "zesty" }]), a);
});
