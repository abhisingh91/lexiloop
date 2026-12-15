 "use client";
import { useState } from "react";
import { Icon, Segmented } from "./ui.js";
import ProgressPanel from "./ProgressPanel.js";
import { MISSIONS, RELATIONS, DURATIONS, LEVEL_OPTIONS, LANGUAGE_OPTIONS, levelNames } from "../lib/modes.js";

export default function SetupScreen({ state, bank, onPref, onStart, onReset, error }) {
  const { prefs } = state;
  const [wordBankOpen, setWordBankOpen] = useState(false);
  const mission = MISSIONS.find((m) => m.id === prefs.mission);
  const language = prefs.language || "en";
  const levels = levelNames(language);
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
        <p className="eyebrow">Vocabulary practice</p>
        <h1>Learn words you will <em>actually use.</em></h1>
        <p className="lead">Short, focused sessions that help you recognise words and use them naturally, with clear feedback on your answers.</p>
      </section>

      <section className="experience-picker" aria-label="Session preferences">
        <div className="experience-copy">
          <strong>Session preferences</strong>
        </div>
        <div className="experience-controls combined-controls">
          <div className="preference-control">
            <div className="preference-description">
              <strong>Choose your interface</strong>
              <span>Pick the look you prefer.</span>
            </div>
            <Segmented label="Choose your interface" value={prefs.visualStyle === "pixel" || prefs.visualStyle === "pixel-light" ? "arcade" : "classic"} onChange={(visualStyle) => onPref({ visualStyle: visualStyle === "arcade" ? "pixel" : "classic" })} options={[
              { value: "classic", label: "Classic" },
              { value: "arcade", label: "Arcade" },
            ]} />
          </div>
          <div className="preference-control">
            <div className="preference-description">
              <strong>Choose your learning language</strong>
              <span>Choose the language you want to practise.</span>
            </div>
            <Segmented label="Choose your learning language" value={language} onChange={(value) => onPref({ language: value, level: "Mixed" })} options={LANGUAGE_OPTIONS} />
          </div>
        </div>
      </section>

      <div className="grid-main">
        <section className="card setup-card" aria-labelledby="setup-title">
          <div className="section-intro">
            <span className="section-kicker">Your next session</span>
            <h2 id="setup-title">Set up your practice</h2>
            <p className="muted small">Choose a pace, a level and how you want to practise.</p>
          </div>
          <div className="options-row options-row-top">
            <Segmented label="Duration" value={prefs.duration} onChange={(duration) => onPref({ duration })} options={DURATIONS} />
            <Segmented label="Level" value={prefs.level} onChange={(level) => onPref({ level })} options={LEVEL_OPTIONS[language]} />
          </div>
          <div className="field practice-field">
            <div className="field-label" id="mission-label">Practice type</div>
            <div className="mission-grid" role="radiogroup" aria-labelledby="mission-label">
              {MISSIONS.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={prefs.mission === m.id}
                  className={prefs.mission === m.id ? "mission active" : "mission"} onClick={() => onPref({ mission: m.id })}>
                  <span className="mission-icon"><Icon name={m.icon} size={20} /></span>
                  <strong>{m.title}</strong>
                  <span className="mission-blurb">{m.blurb}</span>
                  {prefs.mission === m.id && <span className="mission-selected"><Icon name="check" size={13} /> Selected</span>}
                </button>
              ))}
            </div>
          </div>

          {prefs.mission === "relations" && (
            <Segmented label="Relation" value={prefs.relation} onChange={(relation) => onPref({ relation })} options={RELATIONS} />
          )}

          <section className="wordbank">
            <div className="wordbank-summary">
              <span className="wordbank-summary-copy"><strong>Explore the word bank</strong><small>{prefs.level === "Mixed" ? "Browse vocabulary across all levels" : `Browse the ${prefs.level} collection`}</small></span>
              <span className="wordbank-summary-meta"><strong>{visibleWords.length}</strong><span>words</span><button type="button" className="wordbank-view" aria-expanded={wordBankOpen} onClick={() => setWordBankOpen((open) => !open)}>{wordBankOpen ? "Hide list" : "View list"}</button></span>
            </div>
            {wordBankOpen && (
            <div className={`wordbank-levels ${prefs.level === "Mixed" ? "mixed" : "single"}`}>
              {wordGroups.map(({ level, words }) => (
                <section className="wordbank-level" key={level}>
                  <h3>{level}<span>{words.length} words</span></h3>
                  <ul>{words.map((w) => <li key={w.word} title={w.meaning}>{w.word}</li>)}</ul>
                </section>
              ))}
            </div>
            )}
          </section>

          {error && <p className="notice notice-warn" role="alert"><Icon name="alert" size={16} /> {error}</p>}
          <div className="start-row">
            <div className="session-details">
              <p className="session-meta">{mission.title} <span>·</span> {prefs.duration / 60} min <span>·</span> {prefs.level === "Mixed" ? "All levels" : prefs.level}</p>
              <p className="session-note">Answers are reviewed after your session. Some answers may also get an AI check.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={onStart}>Start session <Icon name="arrow" /></button>
          </div>
        </section>
        <ProgressPanel state={state} onReset={onReset} language={language} />
      </div>
    </>
  );
}
