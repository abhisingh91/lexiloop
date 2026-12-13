"use client";
import { Icon, Segmented } from "./ui.js";
import ProgressPanel from "./ProgressPanel.js";
import { MISSIONS, RELATIONS, DURATIONS, LEVEL_OPTIONS } from "../lib/modes.js";

export default function SetupScreen({ state, bank, onPref, onStart, onReset, error }) {
  const { prefs } = state;
  const mission = MISSIONS.find((m) => m.id === prefs.mission);
  const levels = ["B1", "B2", "C1"];
  const supportsPractice = (w) => prefs.mission === "relations"
    ? Boolean(w[prefs.relation === "synonym" ? "synonyms" : "antonyms"]?.length)
    : prefs.mission === "sentence" ? Boolean(w.scene && w.meaning) : Boolean(w.meaning);
  const visibleLevels = prefs.level === "Mixed" ? levels : [prefs.level];
  const visibleWords = bank.filter((w) => visibleLevels.includes(w.level) && supportsPractice(w));
  const wordGroups = visibleLevels.map((level) => ({
    level,
    words: visibleWords.filter((w) => w.level === level),
  }));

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
              <span><strong>Explore the word bank</strong><small>{prefs.level === "Mixed" ? "Browse vocabulary across all levels" : `Browse the ${prefs.level} collection`}</small></span>
              <span className="wordbank-summary-meta"><strong>{visibleWords.length}</strong><span>words</span><span className="wordbank-view">View list</span></span>
            </summary>
            <div className={`wordbank-levels ${prefs.level === "Mixed" ? "mixed" : "single"}`}>
              {wordGroups.map(({ level, words }) => (
                <section className="wordbank-level" key={level}>
                  <h3>{level}<span>{words.length} words</span></h3>
                  <ul>{words.map((w) => <li key={w.word} title={w.meaning}>{w.word}</li>)}</ul>
                </section>
              ))}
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
