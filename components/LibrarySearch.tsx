"use client";

import Link from "next/link";
import { useState } from "react";

type Result = { title: string; snippet: string };

/** heading : variante « Tous les livres » (titre à gauche, champ de recherche simple à droite, résultats en dessous). */
export default function LibrarySearch({ defaultSource = "vikidia", compact, heading }: { defaultSource?: "vikidia" | "wikipedia"; compact?: boolean; heading?: string }) {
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

  const form = heading ? (
    <form className="lib-search" onSubmit={go} role="search">
      <label htmlFor="q" className="sr-only">Chercher un livre ou un sujet</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={loading ? "Recherche…" : "Chercher un livre, un sujet…"} />
    </form>
  ) : (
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
  );

  return (
    <div className="stack">
      {heading ? (
        <div className="lib-head">
          <h2>{heading}</h2>
          {form}
        </div>
      ) : (
        form
      )}
      {error && <div className="error" role="alert">{error}</div>}
      {results && results.length === 0 && <p className="muted">Aucun résultat. Essaie un autre mot.</p>}
      {results && results.length > 0 && heading && (
        <div className="row between">
          <span className="small muted">Résultats {source === "vikidia" ? "sur Vikidia" : "sur Wikipédia"} pour « {q} »</span>
          <button type="button" className="btn ghost sm" onClick={() => setResults(null)}>Effacer</button>
        </div>
      )}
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
