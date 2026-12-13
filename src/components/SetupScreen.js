"use client";
import { Icon, Segmented } from "./ui.js";
import ProgressPanel from "./ProgressPanel.js";
import { MISSIONS, RELATIONS, DURATIONS, LEVEL_OPTIONS } from "../lib/modes.js";

export default function SetupScreen({ state, bank, onPref, onStart, onReset, error }) {
  const { prefs } = state;
  const mission = MISSIONS.find((m) => m.id === prefs.mission);
  const levels = ["B1", "B2", "C1"];
  const counts = Object.fromEntries(levels.map((level) => [level, bank.filter((w) => w.level === level && (
    prefs.mission === "relations" ? Boolean(w[prefs.relation === "synonym" ? "synonyms" : "antonyms"]?.length) :
    prefs.mission === "sentence" ? Boolean(w.scene && w.meaning) : Boolean(w.meaning)
  )).length]));
  const visibleWords = bank.filter((w) => (prefs.level === "Mixed" || w.level === prefs.level) && (
    prefs.mission === "relations" ? Boolean(w[prefs.relation === "synonym" ? "synonyms" : "antonyms"]?.length) :
    prefs.mission === "sentence" ? Boolean(w.scene && w.meaning) : Boolean(w.meaning)
  ));

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Vocabulary practice · B1–C1</p>
        <h1>Learn words you will <em>actually use.</em></h1>
        <p className="lead">Short, focused sessions that help you recognise words and use them naturally, with clear feedback on your answers.</p>
      </section>

      <div className="grid-main">
        <section className="card" aria-labelledby="setup-title">
          <h2 id="setup-title">Start a session</h2>
          <div className="options-row options-row-top">
            <Segmented label="Duration" value={prefs.duration} onChange={(duration) => onPref({ duration })} options={DURATIONS} />
            <Segmented label="Level" value={prefs.level} onChange={(level) => onPref({ level })} options={LEVEL_OPTIONS} />
          </div>
          <div className="field practice-field">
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

          <details className="wordbank">
            <summary>
              <span><strong>Explore the word bank</strong><small>See every word available for this practice type</small></span>
              <span className="wordbank-total">{visibleWords.length} words <Icon name="chevron-down" size={15} /></span>
            </summary>
            <div className="wordbank-levels">
              {levels.map((level) => {
                const words = bank.filter((w) => w.level === level && (prefs.mission === "relations"
                  ? Boolean(w[prefs.relation === "synonym" ? "synonyms" : "antonyms"]?.length)
                  : prefs.mission === "sentence" ? Boolean(w.scene && w.meaning) : Boolean(w.meaning)));
                return <section className="wordbank-level" key={level}>
                  <h3>{level}<span>{counts[level]} words</span></h3>
                  <ul>{words.map((w) => <li key={w.word} title={w.meaning}>{w.word}</li>)}</ul>
                </section>;
              })}
            </div>
          </details>

          {error && <p className="notice notice-warn" role="alert"><Icon name="alert" size={16} /> {error}</p>}
          <div className="start-row">
            <p className="muted small">{mission.title} · {prefs.duration / 60} min · {prefs.level === "Mixed" ? "all levels" : prefs.level}. Answers are checked after the session; some may receive an AI second opinion.</p>
            <button type="button" className="btn btn-primary" onClick={onStart}>Start session <Icon name="arrow" /></button>
          </div>
        </section>
        <ProgressPanel state={state} onReset={onReset} />
      </div>
    </>
  );
}
