"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui.js";
import { PROMPTS, modeLabel } from "../lib/modes.js";

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function PlayScreen({ mission }) {
  const { config, current, entries, index, deckSize, remaining, submit, finish } = mission;
  const [answer, setAnswer] = useState("");
  const inputRef = useRef(null);
  const answered = entries.filter((e) => !e.skipped).length;
  const skipped = entries.length - answered;

  useEffect(() => { inputRef.current?.focus(); }, [current?.word]);

  if (!config || !current) return null;
  const prompt = PROMPTS[config.mode];
  const isSentence = config.mode === "sentence";

  const onSubmit = (e) => { e.preventDefault(); if (submit(answer)) setAnswer(""); };
  const onSkip = () => { if (submit("", true)) setAnswer(""); };

  return (
    <section className="play" aria-label="Practice session">
      <div className="play-bar">
        <div className="play-mode">
          <span className="badge badge-accent">{modeLabel(config.mode)}</span>
          <span className="muted small">{config.level === "Mixed" ? "All levels" : config.level}</span>
        </div>
        <div className="play-actions">
          <span className={remaining <= 10 ? "timer urgent" : "timer"} role="timer" aria-label={`${remaining} seconds remaining`}>
            <Icon name="clock" size={16} /> {clock(remaining)}
          </span>
          <button type="button" className="btn btn-ghost" onClick={() => finish("manual")}>Finish</button>
        </div>
      </div>
      <div className="progress" role="progressbar" aria-label="Time remaining" aria-valuemin={0} aria-valuemax={config.duration} aria-valuenow={remaining}>
        <span style={{ width: `${(remaining / config.duration) * 100}%` }} />
      </div>

      <div className="play-count" role="status" aria-live="polite">
        <span className="play-count-label">Prompts completed</span>
        <strong>{index}</strong>
        <span className="play-count-detail">{answered} answered{skipped ? ` · ${skipped} skipped` : ""}</span>
      </div>

      <article className="card prompt">
        <div className="prompt-meta">
          <span className="badge">{current.level}</span>
          {current.origin === "ai" && <span className="badge badge-accent"><Icon name="spark" size={12} /> AI-generated</span>}
          <span className="prompt-sequence">Prompt {index + 1}</span>
        </div>
        <p className="prompt-label">{prompt.label}{config.mode === "sentence" && <strong> “{current.word}”</strong>}</p>
        {config.mode === "meaning" && <h2 className="prompt-main">{current.meaning}</h2>}
        {(config.mode === "synonym" || config.mode === "antonym") && <h2 className="prompt-main word">{current.word}</h2>}
        {isSentence && <blockquote className="scene"><span>Scene</span>{current.scene}</blockquote>}

        <form onSubmit={onSubmit} className="answer">
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input id="answer" ref={inputRef} value={answer} onChange={(e) => setAnswer(e.target.value)}
            placeholder={prompt.placeholder} autoComplete="off" autoCapitalize="off" spellCheck={isSentence}
            maxLength={isSentence ? 300 : 60} />
          <button type="submit" className="btn btn-primary" disabled={!answer.trim()}>Submit</button>
        </form>
        <div className="prompt-foot">
          <span className="muted small prompt-hint">Press Enter to submit. Answers are reviewed when the session ends.</span>
          <button type="button" className="link skip-link-action" onClick={onSkip}><Icon name="skip" size={14} /> Skip word</button>
        </div>
      </article>
    </section>
  );
}
