"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SharePanel, { type ShareClass } from "./SharePanel";
import { SUBJECT_COLORS, type Book, type Subject } from "@/lib/catalog";

export type ShelfBook = Book & { cover?: string };

/** classes : si fourni (enseignant), chaque livre a un bouton « Partager ». */
export default function Bookshelf({ books, classes }: { books: ShelfBook[]; classes?: ShareClass[] }) {
  const [sharing, setSharing] = useState<ShelfBook | null>(null);
  useEffect(() => {
    if (!sharing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSharing(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sharing]);
  const subjects = Array.from(new Set(books.map((b) => b.subject))) as Subject[];
  const [filter, setFilter] = useState<Subject | "Tout">("Tout");
  const shown = books.filter((b) => filter === "Tout" || b.subject === filter);
  return (
    <div className="stack">
      <div className="row filters" style={{ gap: 8 }} role="group" aria-label="Filtrer par matière">
        {(["Tout", ...subjects] as const).map((s) => (
          <button key={s} type="button" className="pill" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>
      <div className="books">
        {shown.map((b) => (
          <div key={`${b.source}|${b.page}`} className="book-slot">
            <Link href={`/lire/${b.source}/${encodeURIComponent(b.page)}`} className="book">
              <span className={b.cover ? "cover has-img" : "cover"} style={{ background: SUBJECT_COLORS[b.subject] }}>
                <span className="s">{b.subject}</span>
                {b.cover && <img className="cover-img" src={b.cover} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                <span className="t">{b.title}</span>
              </span>
              <span className="small muted">{b.source === "vikidia" ? "Vikidia" : "Wikipédia"}</span>
            </Link>
            {classes && (
              <button type="button" className="btn ghost sm share-book" onClick={() => setSharing(b)}>
                ➤ Partager
              </button>
            )}
          </div>
        ))}
      </div>
      {sharing && classes && (
        <div className="modal-backdrop" onClick={() => setSharing(null)}>
          <div className="card modal stack" role="dialog" aria-modal="true" aria-label={`Partager « ${sharing.title} »`} onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2 style={{ fontSize: 21 }}>Partager « {sharing.title} »</h2>
              <button type="button" className="btn ghost sm" onClick={() => setSharing(null)}>Fermer</button>
            </div>
            <p className="small muted">Le livre apparaîtra dans « Mes devoirs » et en haut de la bibliothèque des élèves choisis.</p>
            <SharePanel
              kind="livre"
              title={sharing.title}
              book={{ source: sharing.source, page: sharing.page, title: sharing.title, subject: sharing.subject }}
              classes={classes}
            />
          </div>
        </div>
      )}
    </div>
  );
}
