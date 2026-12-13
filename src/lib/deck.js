// Deck ordering: unseen words first, previously-missed words resurface, then oldest-seen.

const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * pool:    entries already filtered for mode + level
 * history: { [word]: { seen, last, missed } } for this mode
 */
export function buildDeck(pool, history = {}, rng = Math.random) {
  const unseen = pool.filter((w) => !history[w.word]?.seen);
  const missed = pool.filter((w) => history[w.word]?.seen && history[w.word].missed > 0);
  const mastered = pool.filter((w) => history[w.word]?.seen && history[w.word].missed <= 0);

  // Keep the learning priorities strict: new words first, then words needing review,
  // then previously-correct words. Randomise ties without weakening those priorities.
  const reviewOrder = shuffle(missed, rng).sort((a, b) =>
    history[b.word].missed - history[a.word].missed ||
    history[a.word].last - history[b.word].last
  );
  const masteredOrder = shuffle(mastered, rng).sort((a, b) =>
    history[a.word].last - history[b.word].last
  );

  return [...shuffle(unseen, rng), ...reviewOrder, ...masteredOrder];
}

export const unseenCount = (pool, history = {}) => pool.filter((w) => !history[w.word]?.seen).length;

/** Return the next word, wrapping to the start instead of exhausting the session. */
export const deckWordAt = (deck, index) => deck.length ? deck[index % deck.length] : null;
