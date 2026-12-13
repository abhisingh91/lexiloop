"use client";
import { Icon, Segmented } from "./ui.js";
import ProgressPanel from "./ProgressPanel.js";
import { MISSIONS, RELATIONS, DURATIONS, LEVEL_OPTIONS } from "../lib/modes.js";

export default function SetupScreen({ state, onPref, onStart, onReset, error }) {
  const { prefs } = state;
  const mission = MISSIONS.find((m) => m.id === prefs.mission);
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Vocabulary practice, B1 – C1</p>
        <h1>Learn words you will <em>actually use.</em></h1>
        <p className="lead">Short timed sessions that move you from recognising a word to using it naturally —
          with instant, specific feedback on every answer.</p>
      </section>

      <div className="grid-main">
        <section className="card" aria-labelledby="setup-title">
          <h2 id="setup-title">Start a session</h2>
          <div className="field">
            <div className="field-label" id="mission-label">Practice type</div>
            <div className="mission-grid" role="radiogroup" aria-labelledby="mission-label">
              {MISSIONS.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={prefs.mission === m.id}
                  className={prefs.mission === m.id ? "mission active" : "mission"} onClick={() => onPref({ mission: m.id })}>
                  <span className="mission-icon"><Icon name={m.icon} size={20} /></span>
                  <strong>{m.title}</strong>
                  <span>{m.blurb}</span>
                </button>
              ))}
            </div>
          </div>

          {prefs.mission === "relations" && (
            <Segmented label="Relation" value={prefs.relation} onChange={(relation) => onPref({ relation })} options={RELATIONS} />
          )}
          <div className="options-row">
            <Segmented label="Duration" value={prefs.duration} onChange={(duration) => onPref({ duration })} options={DURATIONS} />
            <Segmented label="Level" value={prefs.level} onChange={(level) => onPref({ level })} options={LEVEL_OPTIONS} />
          </div>

          {error && <p className="notice notice-warn" role="alert"><Icon name="alert" size={16} /> {error}</p>}
          <div className="start-row">
            <p className="muted small">{mission.title} · {prefs.duration / 60} min · {prefs.level === "Mixed" ? "all levels" : prefs.level}.
              Answers are reviewed together when the session ends.</p>
            <button type="button" className="btn btn-primary" onClick={onStart}>Start session <Icon name="arrow" /></button>
          </div>
        </section>
        <ProgressPanel state={state} onReset={onReset} />
      </div>
    </>
  );
}
