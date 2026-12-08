"use client";

import Link from "next/link";
import { safeText } from "@/lib/moderation";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Share } from "@/lib/shares";

const fmt = (iso: string) => new Date(iso).toLocaleString("fr-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Liste des partages de l'enseignant, avec statut (envoyé / programmé) et bouton pour annuler. */
export default function ShareList({ shares, empty }: { shares: Share[]; empty?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const now = new Date().toISOString();

  async function remove(id: string) {
    if (!confirm("Annuler ce partage ? Les élèves ne le verront plus.")) return;
    setBusy(id);
    const res = await fetch(`/api/partages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setBusy("");
    if (res.ok) router.refresh();
    else alert(await res.text());
  }

  if (!shares.length && empty) return <p className="muted">{empty}</p>;
  if (!shares.length) return <p className="muted">Aucun partage pour l'instant. Partagez un livre depuis la bibliothèque, ou une activité depuis « Créer avec l'IA ».</p>;

  return (
    <ul className="share-list">
      {shares.map((s) => {
        const later = s.publishAt > now;
        return (
          <li key={s.id}>
            <span>{s.kind === "livre" ? "📗" : s.kind === "quiz" ? "🎯" : "📝"}</span>
            <span className="grow">
              <strong>
                {s.kind === "livre" && s.book ? (
                  <Link href={`/lire/${s.book.source}/${encodeURIComponent(s.book.page)}`}>{s.title}</Link>
                ) : s.kind === "quiz" ? (
                  <Link href={`/enseignant/partages/${s.id}`}>{s.title}</Link>
                ) : (
                  s.title
                )}
              </strong>
              <br />
              <span className="small muted">→ {s.targetLabel}{s.kind === "quiz" ? (s.anonymous ? " · quiz anonyme" : " · quiz avec les noms") : ""}{s.note ? (safeText(s.note) ? ` · « ${s.note} »` : " · message masqué aux élèves (mot inapproprié)") : ""}</span>
              {s.kind === "quiz" && !later && (
                <>
                  <br />
                  <Link href={`/enseignant/partages/${s.id}`} className="small" style={{ fontWeight: 600 }}>Voir les résultats →</Link>
                </>
              )}
            </span>
            <span className="badge" style={later ? { background: "var(--warn-bg)", color: "var(--warn-ink)" } : { background: "var(--ok-bg)", color: "var(--ok-ink)" }}>
              {later ? `Programmé · ${fmt(s.publishAt)}` : `Envoyé · ${fmt(s.publishAt)}`}
            </span>
            {s.dueAt && (
              <span className="badge" style={s.dueAt < now ? { background: "#f1f5f9", color: "var(--muted)" } : { background: "var(--tint)", color: "var(--primary-dark)" }}>
                {s.dueAt < now ? "Terminé" : "À rendre"} · {fmt(s.dueAt)}
              </span>
            )}
            <button type="button" className="btn ghost sm upload-remove" onClick={() => remove(s.id)} disabled={busy === s.id}>
              {busy === s.id ? "…" : "Annuler"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
