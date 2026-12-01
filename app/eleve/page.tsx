import Shell from "@/components/Shell";
import Library from "@/components/Library";
import LibrarySearch from "@/components/LibrarySearch";
import { requireUser } from "@/lib/session";
import { booksFor, type Book, type Subject } from "@/lib/catalog";
import { sharesForStudent } from "@/lib/shares";

export default async function ElevePage() {
  const user = await requireUser(["eleve"]);
  const level = user.level ?? "primaire";
  const first = user.name.split(" ")[0];
  const shared = await sharesForStudent(user).catch(() => []);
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
        <p className="muted">Des livres choisis pour ton niveau. Ouvre-en un : ton assistant t'aide pendant la lecture.</p>
      </div>
      {recommended.length > 0 && (
        <section className="stack" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 22 }}>⭐ Recommandés par ton enseignant</h2>
          <Library books={recommended} />
        </section>
      )}
      <LibrarySearch defaultSource="vikidia" compact />
      <Library books={booksFor(level)} />
    </Shell>
  );
}
