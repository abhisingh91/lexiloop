"use client";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Header from "./Header.js";
import SetupScreen from "./SetupScreen.js";
import PlayScreen from "./PlayScreen.js";
import ResultsScreen from "./ResultsScreen.js";
import { useMission } from "../hooks/useMission.js";
import { mergeBank } from "../lib/vocabulary.js";
import { engineMode } from "../lib/modes.js";
import { DEFAULT_STATE, applyResults, getServerState, getState, subscribe, updateState } from "../lib/storage.js";

export default function App() {
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  const { prefs } = state;
  const bank = useMemo(() => mergeBank(prefs.language || "en"), [prefs.language]);
  const [error, setError] = useState("");
  const mission = useMission({ onReviewed: (payload) => updateState((s) => applyResults(s, payload)) });

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = prefs.theme === "system" ? (query.matches ? "dark" : "light") : prefs.theme;
    };
    document.documentElement.dataset.visualStyle = prefs.visualStyle === "pixel" || prefs.visualStyle === "pixel-light" ? "pixel" : "classic";
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [prefs.theme, prefs.visualStyle]);

  const setPref = useCallback((patch) => updateState((s) => ({ ...s, prefs: { ...s.prefs, ...patch } })), []);

  const startSession = useCallback(() => {
    const mode = engineMode(prefs.mission, prefs.relation);
    const historyKey = prefs.language === "hi" ? `hi:${mode}` : mode;
    const count = mission.start({ mode, language: prefs.language || "en", level: prefs.level, duration: prefs.duration }, bank, state.history[historyKey]);
    if (!count) { setError("No words are available for this selection yet. Try another level or practice type."); return; }
    setError("");
  }, [prefs, bank, state.history, mission]);

  const goHome = useCallback(() => { setError(""); mission.reset(); }, [mission]);

  return (
    <div className={`shell ${prefs.visualStyle === "pixel" || prefs.visualStyle === "pixel-light" ? "theme-pixel" : ""}`}>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header theme={prefs.theme} visualStyle={prefs.visualStyle || "classic"} onTheme={(theme) => setPref({ theme })} onHome={goHome}
        inSession={mission.phase === "playing"} busy={mission.phase === "done" && mission.review.status === "loading"} />
      <main id="main" className="main">
        {mission.phase === "idle" && (
          <SetupScreen state={state} bank={bank} onPref={setPref} onStart={startSession} error={error}
            onReset={() => updateState((current) => {
              const isHindi = (prefs.language || "en") === "hi";
              const history = Object.fromEntries(Object.entries(current.history).filter(([key]) => isHindi ? !key.startsWith("hi:") : key.startsWith("hi:")));
              const best = Object.fromEntries(Object.entries(current.best).filter(([key]) => isHindi ? !key.startsWith("hi:") : key.startsWith("hi:")));
              const sessions = current.sessions.filter((session) => ((session.language || "en") === "hi") !== isHindi);
              return { ...current, history, best, sessions };
            })} />
        )}
        {mission.phase === "playing" && <PlayScreen mission={mission} />}
        {mission.phase === "done" && <ResultsScreen mission={mission} onAgain={startSession} onHome={goHome} />}
      </main>
      <footer className="footer">
        <span>Your progress stays in this browser. Answers that need an AI second opinion are sent to Google Gemini for feedback.</span>
      </footer>
    </div>
  );
}
