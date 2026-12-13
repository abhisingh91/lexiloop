"use client";
import { Badge, Icon } from "./ui.js";
import { modeLabel } from "../lib/modes.js";

const REASON = {
  deck: "You've practised every word currently available for this selection.",
  manual: "Session finished early.",
  time: "Time is up.",
};

const VERDICT = {
  correct: { tone: "success", text: "Correct", icon: "check" },
  incorrect: { tone: "danger", text: "Needs work", icon: "x" },
  unverified: { tone: "neutral", text: "Not verified", icon: "info" },
};

function promptFor(e) {
  if (e.mode === "meaning") return e.meaning;
  if (e.mode === "sentence") return `${e.scene} — use “${e.word}”.`;
  return `${e.mode === "synonym" ? "Synonym" : "Antonym"} for “${e.word}”`;
}

function referenceFor(e) {
  if (e.mode === "meaning") return { label: "Target word", value: e.word };
  if (e.mode === "synonym" && e.synonyms?.length) return { label: "Other synonyms", value: e.synonyms.join(", ") };
  if (e.mode === "antonym" && e.antonyms?.length) return { label: "Other antonyms", value: e.antonyms.join(", ") };
  if (e.mode === "sentence" && e.example) return { label: "Example sentence", value: e.example };
  return null;
}

export default function ResultsScreen({ mission, onAgain, onHome }) {
  const { config, entries, review, reason, retryReview } = mission;
  const answered = entries.filter((e) => !e.skipped);
  const skippedEntries = entries.filter((e) => e.skipped);
  const skipped = skippedEntries.length;
  const loading = review.status === "loading";
  const results = review.results;
  const correct = results.filter((r) => r.verdict === "correct").length;
  const verified = results.filter((r) => r.verdict !== "unverified").length;
  const unverified = results.length - verified;
  const accuracy = verified ? Math.round((correct / verified) * 100) : null;

  return (
    <section className="results" aria-label="Session results" aria-busy={loading}>
      <p className="eyebrow">{modeLabel(config.mode)} · session complete</p>
      <h1 className="h1-sm">Session summary</h1>
      <p className="muted">{REASON[reason]}</p>

      {answered.length === 0 && <p className="notice">No answers were submitted in this session.</p>}

      {loading && <div className="notice" role="status"><span className="spinner" /> Reviewing your answers…</div>}

      {review.fallback && (
        <div className="notice notice-warn" role="status">
          <Icon name="alert" size={16} />
          <div>
            <strong>AI review couldn&apos;t connect.</strong> Locally checkable answers are scored; uncertain answers are marked Not verified.
            <div><button type="button" className="btn btn-secondary" onClick={retryReview}><Icon name="refresh" size={16} /> Retry AI review</button></div>
          </div>
        </div>
      )}

      {review.status === "error" && (
        <div className="notice notice-warn" role="alert">
          <Icon name="alert" size={16} />
          <div>
            <strong>Review unavailable.</strong> {review.error} Your answers are safe — nothing was marked wrong.
            <div><button type="button" className="btn btn-secondary" onClick={retryReview}><Icon name="refresh" size={16} /> Retry review</button></div>
          </div>
        </div>
      )}

      {skipped > 0 && (
        <section className="skipped-review" aria-labelledby="skipped-review-title">
          <h2 id="skipped-review-title">Words to revisit <span>{skipped}</span></h2>
          <ul>
            {skippedEntries.map((entry, i) => (
              <li key={`${entry.word}-skipped-${i}`}>
                <strong>{entry.word}</strong>
                <span>{entry.meaning}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.status === "done" && answered.length > 0 && (
        <>
          <dl className="stats stats-lg">
            <div><dt>Score</dt><dd>{correct * 10}</dd></div>
            <div><dt>Accuracy</dt><dd>{accuracy === null ? "—" : `${accuracy}%`}</dd></div>
            <div><dt>Answered</dt><dd>{answered.length}</dd></div>
            <div><dt>Skipped</dt><dd>{skipped}</dd></div>
          </dl>
          {unverified > 0 && (
            <p className="notice">
              <Icon name="info" size={16} />
              <span>{unverified} answer{unverified > 1 ? "s were" : " was"} not verified.
                They are excluded from your accuracy rather than guessed.</span>
            </p>
          )}
          <ol className="review-list">
            {answered.map((e, i) => {
              const r = results[i];
              const v = VERDICT[r.verdict];
              const reference = referenceFor(e);
              return (
                <li key={`${e.word}-${i}`} className="review-item">
                  <div className="review-top">
                    <Badge tone={v.tone}><Icon name={v.icon} size={12} /> {v.text}</Badge>
                    {r.source === "ai" && <Badge tone="accent"><Icon name="spark" size={12} /> AI reviewed</Badge>}
                  </div>
                  <p className="review-prompt">{promptFor(e)}</p>
                  <p className="review-answer"><span>Your answer</span>{e.response}</p>
                  {r.feedback && <p className="review-feedback">{r.feedback}</p>}
                  {r.suggestion && <p className="review-suggestion"><span>Suggested</span>{r.suggestion}</p>}
                  {reference && <p className="review-reference"><span>{reference.label}</span>{reference.value}</p>}
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="results-actions">
        <button type="button" className="btn btn-primary" onClick={onAgain} disabled={loading}>Practise again <Icon name="arrow" /></button>
        <button type="button" className="btn btn-secondary" onClick={onHome} disabled={loading}>Back to start</button>
      </div>
    </section>
  );
}
