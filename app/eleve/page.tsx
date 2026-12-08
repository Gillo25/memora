import Shell from "@/components/Shell";
import { safeText } from "@/lib/moderation";
import Library from "@/components/Library";
import LibrarySearch from "@/components/LibrarySearch";
import { requireUser } from "@/lib/session";
import { booksFor, type Book, type Subject } from "@/lib/catalog";
import { sharesForStudent } from "@/lib/shares";
import Link from "next/link";
import { unseenCount } from "@/components/Shell";
import { pdfBooksForStudent } from "@/lib/pdfbooks";
import AssistantDock from "@/components/AssistantDock";
import TutorChat from "@/components/TutorChat";
import { homeSuggestions } from "@/lib/assistant";

export default async function ElevePage() {
  const user = await requireUser(["eleve"]);
  const level = user.level ?? "primaire";
  const first = user.name.split(" ")[0];
  const shared = await sharesForStudent(user).catch(() => []);
  const unseen = await unseenCount(user);
  const pdfs = await pdfBooksForStudent(user).catch(() => []);
  const seen = new Set<string>();
  const recommended: Book[] = shared
    .filter((s) => s.kind === "livre" && s.book)
    .map((s) => ({ page: s.book!.page, title: s.book!.title, subject: s.book!.subject as Subject, source: s.book!.source, levels: [level] }))
    .filter((b) => !seen.has(b.page) && !!seen.add(b.page));
  return (
    <Shell user={user} active="/eleve">
      <div className="stack" style={{ gap: 4 }}>
        <span className="kicker">{level === "primaire" ? `Bonjour ${first} 👋` : `Salut ${first} 👋`} · {user.classLabel}</span>
        <h1>Ma bibliothèque</h1>
        <p className="muted">Des livres choisis pour ton niveau. Ouvre-en un, ou demande à la goutte de t'en conseiller un.</p>
      </div>
      {unseen > 0 && (
        <Link href="/eleve/devoirs" className="notif-banner">
          <span className="nav-badge">{unseen}</span>
          <span><strong>{unseen === 1 ? "1 nouveauté" : `${unseen} nouveautés`}</strong> de ton enseignant · Voir dans « Mes devoirs » →</span>
        </Link>
      )}
      {recommended.length > 0 && (
        <section className="stack" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 22 }}>⭐ Recommandés par ton enseignant</h2>
          <Library books={recommended} />
        </section>
      )}
      {pdfs.length > 0 && (
        <section className="stack" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 22 }}>📚 Livres de ma classe</h2>
          <div className="pdf-books">
            {pdfs.map((b) => (
              <Link key={b.id} href={`/livre-pdf/${b.id}`} className="pdf-book">
                <span className="pdf-icon" aria-hidden="true">PDF</span>
                <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <strong>{b.title}</strong>
                  <span className="small muted">{b.subject} · {b.teacherName}</span>
                  {safeText(b.note) && <span className="small">« {safeText(b.note)} »</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <LibrarySearch defaultSource="vikidia" compact />
      <Library books={booksFor(level)} />
      <AssistantDock tips={["Je te conseille un livre ?", "Tu veux réviser ? Clique sur moi !", "Je peux te résumer une page !"]}>
        <TutorChat level={level} suggestions={homeSuggestions(level, recommended[0])} />
      </AssistantDock>
    </Shell>
  );
}
