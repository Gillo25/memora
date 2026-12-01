"use client";

import Link from "next/link";
import { useState } from "react";
import { SUBJECT_COLORS, type Book, type Subject } from "@/lib/catalog";

export type ShelfBook = Book & { cover?: string };

export default function Bookshelf({ books }: { books: ShelfBook[] }) {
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
          <Link key={b.page} href={`/lire/${b.source}/${encodeURIComponent(b.page)}`} className="book">
            <span className={b.cover ? "cover has-img" : "cover"} style={{ background: SUBJECT_COLORS[b.subject] }}>
              <span className="s">{b.subject}</span>
              {b.cover && <img className="cover-img" src={b.cover} alt="" loading="lazy" referrerPolicy="no-referrer" />}
              <span className="t">{b.title}</span>
            </span>
            <span className="small muted">{b.source === "vikidia" ? "Vikidia" : "Wikipédia"}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
