"use client";
import { useState } from "react";
import { Icon } from "./ui.js";
import { modeLabel } from "../lib/modes.js";

const date = (ts) => new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function ProgressPanel({ state, onReset }) {
  const [confirming, setConfirming] = useState(false);
  const { sessions, history, best, bank } = state;
  const words = new Set(Object.values(history).flatMap((m) => Object.keys(m))).size;
  const verified = sessions.reduce((n, s) => n + s.verified, 0);
  const correct = sessions.reduce((n, s) => n + s.correct, 0);
  const accuracy = verified ? Math.round((correct / verified) * 100) : null;
  const top = Math.max(0, ...Object.values(best));

  return (
    <section className="card" aria-labelledby="progress-title">
      <div className="card-head">
        <h2 id="progress-title">Your progress</h2>
        {sessions.length > 0 && (confirming ? (
          <span className="confirm">
            Erase all progress?
            <button type="button" className="link danger" onClick={() => { onReset(); setConfirming(false); }}>Yes, erase</button>
            <button type="button" className="link" onClick={() => setConfirming(false)}>Cancel</button>
          </span>
        ) : (
          <button type="button" className="link" onClick={() => setConfirming(true)}><Icon name="trash" size={14} /> Reset</button>
        ))}
      </div>
      {sessions.length === 0 ? (
        <p className="muted">Complete your first session and your stats will appear here. Everything is stored privately on this device.</p>
      ) : (
        <>
          <dl className="stats">
            <div><dt>Sessions</dt><dd>{sessions.length}</dd></div>
            <div><dt>Words practised</dt><dd>{words}</dd></div>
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
          {bank.length > 0 && <p className="muted small"><Icon name="spark" size={13} /> {bank.length} AI-generated words added to your deck.</p>}
        </>
      )}
    </section>
  );
}
