"use client";

import Link from "next/link";
import { useState } from "react";

type Result = { title: string; snippet: string };

export default function LibrarySearch({ defaultSource = "vikidia", compact }: { defaultSource?: "vikidia" | "wikipedia"; compact?: boolean }) {
  const [q, setQ] = useState("");
  const [source, setSource] = useState(defaultSource);
  const [results, setResults] = useState<Result[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/recherche?source=${source}&q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de recherche");
      setResults(data.results);
    } catch (err) {
      setError((err as Error).message);
      setResults(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack">
      <form className={compact ? "row search-form compact" : "row search-form"} onSubmit={go}>
        <label htmlFor="q" className="sr-only">Rechercher un sujet</label>
        <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un sujet : volcans, Calvin, fractions…" style={{ flex: "1 1 280px", width: "auto" }} />
        <label htmlFor="src" className="sr-only">Source</label>
        <select id="src" value={source} onChange={(e) => setSource(e.target.value as "vikidia" | "wikipedia")} style={{ width: "auto" }}>
          <option value="vikidia">Vikidia (8-13 ans)</option>
          <option value="wikipedia">Wikipédia</option>
        </select>
        <button className="btn" type="submit" disabled={loading}>{loading ? "Recherche…" : "Chercher"}</button>
      </form>
      {error && <div className="error" role="alert">{error}</div>}
      {results && results.length === 0 && <p className="muted">Aucun résultat. Essaie un autre mot.</p>}
      {results && results.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          {results.map((r) => (
            <li key={r.title} className="soft">
              <Link href={`/lire/${source}/${encodeURIComponent(r.title)}`} style={{ fontWeight: 700 }}>{r.title}</Link>
              {r.snippet && <p className="small muted" style={{ marginTop: 4 }}>{r.snippet}…</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
