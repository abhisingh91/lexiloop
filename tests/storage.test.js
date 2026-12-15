import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STATE, applyResults } from "../src/lib/storage.js";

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
  assert.equal(next.history.meaning.lucid.missed, 1); // skipped words are queued for review
  assert.equal(next.history.meaning.vivid.missed, 0); // unverified is never penalised
  assert.deepEqual(next.sessions[0], { ts: 1000, mode: "meaning", language: "en", level: "B2", correct: 1, verified: 2, answered: 3, score: 10 });
  assert.equal(next.best.meaning, 10);
});


test("skip-only sessions are saved and queued for another attempt without scoring", () => {
  const next = applyResults(DEFAULT_STATE, {
    mode: "synonym",
    level: "B1",
    entries: [{ word: "lucid", skipped: true }],
    results: [],
  }, 2000);
  assert.equal(next.history.synonym.lucid.seen, 1);
  assert.equal(next.history.synonym.lucid.missed, 1);
  assert.deepEqual(next.sessions[0], {
    ts: 2000, mode: "synonym", language: "en", level: "B1", correct: 0, verified: 0, answered: 0, score: 0,
  });
});
