"use client";
import { useState } from "react";
import { Icon } from "./ui.js";
import { modeLabel } from "../lib/modes.js";

const date = (ts) => new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function ProgressPanel({ state, onReset, language = "en" }) {
  const [confirming, setConfirming] = useState(false);
  const { history, best } = state;
  const sessions = state.sessions.filter((s) => (s.language || "en") === language);
  const keys = Object.keys(history).filter((key) => language === "hi" ? key.startsWith("hi:") : !key.startsWith("hi:"));
  const words = new Set(keys.flatMap((key) => Object.keys(history[key] || {}))).size;
  const verified = sessions.reduce((n, s) => n + s.verified, 0);
  const correct = sessions.reduce((n, s) => n + s.correct, 0);
  const accuracy = verified ? Math.round((correct / verified) * 100) : null;
  const bestKeys = Object.keys(best).filter((key) => language === "hi" ? key.startsWith("hi:") : !key.startsWith("hi:"));
  const top = Math.max(0, ...bestKeys.map((key) => best[key] || 0));

  return (
    <section className="card" aria-labelledby="progress-title">
      <div className="card-head">
        <h2 id="progress-title">Your progress</h2>
        {sessions.length > 0 && (confirming ? (
          <span className="confirm">
            Erase {language === "hi" ? "Hindi" : "English"} progress?
            <button type="button" className="link danger" onClick={() => { onReset(); setConfirming(false); }}>Yes, erase</button>
            <button type="button" className="link" onClick={() => setConfirming(false)}>Cancel</button>
          </span>
        ) : (
          <button type="button" className="link" onClick={() => setConfirming(true)}><Icon name="trash" size={14} /> Reset</button>
        ))}
      </div>
      {sessions.length === 0 ? (
        <p className="muted">Complete your first {language === "hi" ? "Hindi" : "English"} session and your stats will appear here. Everything is stored privately on this device.</p>
      ) : (
        <>
          <dl className="stats">
            <div><dt>Sessions</dt><dd>{sessions.length}</dd></div>
            <div><dt>Words encountered</dt><dd>{words}</dd></div>
            <div><dt>Accuracy</dt><dd>{accuracy === null ? "—" : `${accuracy}%`}</dd></div>
            <div><dt>Best score</dt><dd>{top}</dd></div>
          </dl>
          <ul className="recent" aria-label="Recent sessions">
            {sessions.slice(0, 4).map((s) => (
              <li key={s.ts}>
                <span>{date(s.ts)} · {modeLabel(s.mode)} · {s.level === "Mixed" ? "All levels" : s.level}</span>
                <b>{s.score} pts{s.verified ? ` · ${Math.round((s.correct / s.verified) * 100)}%` : ""}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
