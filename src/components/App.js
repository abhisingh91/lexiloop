"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Header from "./Header.js";
import SetupScreen from "./SetupScreen.js";
import PlayScreen from "./PlayScreen.js";
import ResultsScreen from "./ResultsScreen.js";
import { useMission } from "../hooks/useMission.js";
import { mergeBank, supports } from "../lib/vocabulary.js";
import { unseenCount } from "../lib/deck.js";
import { engineMode } from "../lib/modes.js";
import {
  DEFAULT_STATE, applyResults, getServerState, getState, mergeGenerated, subscribe, updateState,
} from "../lib/storage.js";

export default function App() {
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  const { prefs } = state;
  const bank = useMemo(() => mergeBank(state.bank), [state.bank]);
  const [error, setError] = useState("");
  const requested = useRef(new Set());

  const mission = useMission({ onReviewed: (payload) => updateState((s) => applyResults(s, payload)) });

  // Resolve and apply the colour theme (system follows the OS and updates live).
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = prefs.theme === "system" ? (query.matches ? "dark" : "light") : prefs.theme;
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [prefs.theme]);

  const setPref = useCallback((patch) => updateState((s) => ({ ...s, prefs: { ...s.prefs, ...patch } })), []);

  // Top up the deck with AI words in the background when a mode is nearly exhausted. Never blocks play.
  const expandBank = useCallback((mode, level) => {
    const key = `${mode}:${level}`;
    const pool = bank.filter((w) => supports(w, mode) && (level === "Mixed" || w.level === level));
    if (requested.current.has(key) || unseenCount(pool, state.history[mode]) >= 8) return;
    requested.current.add(key);
    fetch("/api/words", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, level, exclude: state.bank.map((w) => w.word) }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.words?.length) updateState((s) => mergeGenerated(s, data.words)); })
      .catch(() => requested.current.delete(key));
  }, [bank, state.history, state.bank]);

  const startSession = useCallback(() => {
    const mode = engineMode(prefs.mission, prefs.relation);
    const count = mission.start({ mode, level: prefs.level, duration: prefs.duration }, bank, state.history[mode]);
    if (!count) { setError("No words are available for this selection yet. Try another level or practice type."); return; }
    setError("");
    expandBank(mode, prefs.level);
  }, [prefs, bank, state.history, mission, expandBank]);

  const goHome = useCallback(() => { setError(""); mission.reset(); }, [mission]);

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <Header theme={prefs.theme} onTheme={(theme) => setPref({ theme })} onHome={goHome} inSession={mission.phase === "playing"} />
      <main id="main" className="main">
        {mission.phase === "idle" && (
          <SetupScreen state={state} onPref={setPref} onStart={startSession} error={error}
            onReset={() => updateState(() => ({ ...DEFAULT_STATE, prefs: state.prefs }))} />
        )}
        {mission.phase === "playing" && <PlayScreen mission={mission} />}
        {mission.phase === "done" && <ResultsScreen mission={mission} onAgain={startSession} onHome={goHome} />}
      </main>
      <footer className="footer">
        <span>Progress is stored privately in this browser. Sentence and relation answers that need a second opinion are sent to Google Gemini for review.</span>
      </footer>
    </div>
  );
}
