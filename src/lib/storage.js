// Versioned local persistence exposed as an external store (safe with SSR + React 19).
const KEY = "lexiloop:v3";

export const DEFAULT_STATE = Object.freeze({
  version: 3,
  prefs: { language: "en", mission: "meaning", relation: "synonym", duration: 180, level: "Mixed", theme: "system", visualStyle: "classic" },
  history: {},
  bank: [],
  sessions: [],
  best: {},
});

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || raw.version !== 3) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...raw, bank: [], prefs: { ...DEFAULT_STATE.prefs, ...raw.prefs } };
  } catch { return DEFAULT_STATE; }
}

let current = null;
const listeners = new Set();
export const getServerState = () => DEFAULT_STATE;
export function getState() {
  if (current === null) current = typeof window === "undefined" ? DEFAULT_STATE : read();
  return current;
}
export function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function updateState(fn) {
  current = fn(getState());
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}

export function applyResults(state, { mode, level, language = "en", entries, results }, now = Date.now()) {
  const historyKey = language === "hi" ? `hi:${mode}` : mode;
  const modeHistory = { ...(state.history[historyKey] || {}) };
  let verified = 0, correct = 0, ri = 0;
  for (const e of entries) {
    const prev = modeHistory[e.word] || { seen: 0, last: 0, missed: 0 };
    let missed = prev.missed;
    if (e.skipped) {
      // A skipped prompt signals that the learner wants to move on, not that
      // they know the word. Keep it in the review queue without affecting score.
      missed += 1;
    } else {
      const r = results[ri++];
      if (r.verdict === "correct") { verified++; correct++; missed = Math.max(0, missed - 1); }
      else if (r.verdict === "incorrect") { verified++; missed += 1; }
    }
    modeHistory[e.word] = { seen: prev.seen + 1, last: now, missed };
  }
  const score = correct * 10;
  const session = { ts: now, mode, language, level, correct, verified, answered: entries.filter((e) => !e.skipped).length, score };
  return {
    ...state,
    history: { ...state.history, [historyKey]: modeHistory },
    sessions: [session, ...state.sessions].slice(0, 50),
    best: { ...state.best, [historyKey]: Math.max(state.best[historyKey] || 0, score) },
  };
}
