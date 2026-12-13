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
  const seen = pool.filter((w) => history[w.word]?.seen).sort((a, b) => history[a.word].last - history[b.word].last);
  const rank = new Map();
  pool.forEach((w) => {
    const h = history[w.word];
    if (!h?.seen) rank.set(w.word, rng());
    else {
      const pos = seen.indexOf(w) / Math.max(1, seen.length);
      rank.set(w.word, 0.6 + pos * 2 - (h.missed > 0 ? 1.8 : 0) + rng() * 0.3);
    }
  });
  return shuffle(pool, rng).sort((a, b) => rank.get(a.word) - rank.get(b.word));
}

export const unseenCount = (pool, history = {}) => pool.filter((w) => !history[w.word]?.seen).length;

/** Return the next word, wrapping to the start instead of exhausting the session. */
export const deckWordAt = (deck, index) => deck.length ? deck[index % deck.length] : null;
