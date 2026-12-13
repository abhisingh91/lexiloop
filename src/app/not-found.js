import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell"><main className="main results">
      <p className="eyebrow">404</p>
      <h1 className="h1-sm">Page not found</h1>
      <div className="results-actions"><Link className="btn btn-primary" href="/">Back to LexiLoop</Link></div>
    </main></div>
  );
}
