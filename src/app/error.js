"use client";

export default function Error({ reset }) {
  return (
    <div className="shell"><main className="main results">
      <h1 className="h1-sm">Something went wrong</h1>
      <p className="muted">An unexpected error occurred. Your saved progress is not affected.</p>
      <div className="results-actions"><button type="button" className="btn btn-primary" onClick={reset}>Try again</button></div>
    </main></div>
  );
}
