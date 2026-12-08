"use client";

import { useRouter } from "next/navigation";
import { safeText } from "@/lib/moderation";
import { useState } from "react";
import type { PdfBook } from "@/lib/pdfbooks";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("fr-CH", { day: "numeric", month: "short", year: "numeric" });

/** Livres PDF envoyés par l'enseignant, avec bouton pour les retirer. */
export default function PdfList({ books, canDelete }: { books: PdfBook[]; canDelete?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");

  async function remove(b: PdfBook) {
    if (!confirm(`Retirer « ${b.title} » ? Les élèves de ${b.classLabel} ne pourront plus l'ouvrir.`)) return;
    setBusy(b.id);
    const res = await fetch(`/api/livres-pdf?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
    setBusy("");
    if (res.ok) router.refresh();
    else alert(await res.text());
  }

  if (!books.length) return <p className="muted">Aucun livre PDF pour l'instant.</p>;
  return (
    <ul className="share-list">
      {books.map((b) => (
        <li key={b.id}>
          <span className="pdf-icon" aria-hidden="true">PDF</span>
          <span className="grow">
            <strong><a href={`/livre-pdf/${b.id}`}>{b.title}</a></strong>
            <br />
            <span className="small muted">{b.subject} · {(b.size / 1048576).toFixed(1)} Mo · ajouté le {fmt(b.createdAt)}{b.note ? (safeText(b.note) ? ` · « ${b.note} »` : " · message masqué (mot inapproprié)") : ""}</span>
          </span>
          <span className="badge">→ Classe {b.classLabel}</span>
          {canDelete && (
            <button type="button" className="btn ghost sm upload-remove" onClick={() => remove(b)} disabled={busy === b.id}>
              {busy === b.id ? "…" : "Retirer"}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
