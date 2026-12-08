import Link from "next/link";
import { safeText } from "@/lib/moderation";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { getPdfBook, canOpen } from "@/lib/pdfbooks";
import { homeFor } from "@/lib/users";

/** Lecture d'un livre PDF de la classe. */
export default async function LivrePdfPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const book = await getPdfBook(id).catch(() => null);
  if (!book || !canOpen(user, book)) notFound();
  const back = user.role === "eleve" ? "/eleve" : "/enseignant/livres-pdf";
  const file = `/api/livres-pdf/${book.id}`;
  return (
    <Shell user={user} active={user.role === "eleve" ? homeFor(user) : "/enseignant/livres-pdf"} compact>
      <div className="row between">
        <Link href={back}>← {user.role === "eleve" ? "Ma bibliothèque" : "Mes livres PDF"}</Link>
        <span className="small muted">Livre de la classe {book.classLabel} · ajouté par {book.teacherName}</span>
      </div>
      <div className="row between" style={{ alignItems: "flex-end" }}>
        <div className="stack" style={{ gap: 4 }}>
          <span className="kicker">{book.subject}</span>
          <h1>{book.title}</h1>
        </div>
        <a href={file} target="_blank" rel="noopener" className="btn ghost sm">Ouvrir en plein écran</a>
      </div>
      {safeText(book.note) && <p className="todo-note">« {safeText(book.note)} »</p>}
      <iframe className="pdf-frame" src={file} title={`Livre : ${book.title}`} />
    </Shell>
  );
}
