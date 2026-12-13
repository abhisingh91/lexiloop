import test from "node:test";
import assert from "node:assert/strict";
import { buildDeck, deckWordAt, unseenCount } from "../src/lib/deck.js";

const pool = ["a", "b", "c", "d", "e"].map((word) => ({ word }));
const rng = () => 0.5;

test("deck contains every word exactly once", () => {
  const deck = buildDeck(pool, {}, Math.random);
  assert.deepEqual(deck.map((w) => w.word).sort(), ["a", "b", "c", "d", "e"]);
});

test("unseen words come before seen words", () => {
  const history = { a: { seen: 1, last: 1, missed: 0 }, b: { seen: 1, last: 2, missed: 0 } };
  const deck = buildDeck(pool, history, rng).map((w) => w.word);
  assert.ok(["a", "b"].every((w) => deck.indexOf(w) > deck.indexOf("e")));
});

test("missed words resurface ahead of mastered ones", () => {
  const history = { a: { seen: 2, last: 5, missed: 2 }, b: { seen: 2, last: 1, missed: 0 }, c: { seen: 2, last: 2, missed: 0 }, d: { seen: 2, last: 3, missed: 0 }, e: { seen: 2, last: 4, missed: 0 } };
  assert.equal(buildDeck(pool, history, rng)[0].word, "a");
  assert.equal(unseenCount(pool, history), 0);
});


test("deck wraps around so a timed session never runs out of words", () => {
  assert.equal(deckWordAt(pool, 0).word, "a");
  assert.equal(deckWordAt(pool, pool.length).word, "a");
  assert.equal(deckWordAt(pool, pool.length + 2).word, "c");
  assert.equal(deckWordAt([], 20), null);
});


test("fresh deck builds produce a different shuffled order", () => {
  const seeded = (seed) => () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const first = buildDeck(pool, {}, seeded(17)).map((w) => w.word);
  const nextCycle = buildDeck(pool, {}, seeded(83)).map((w) => w.word);
  assert.notDeepEqual(first, nextCycle);
});
