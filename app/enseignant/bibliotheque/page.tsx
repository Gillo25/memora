import Shell from "@/components/Shell";
import Library from "@/components/Library";
import LibrarySearch from "@/components/LibrarySearch";
import { requireUser } from "@/lib/session";
import { booksFor } from "@/lib/catalog";
import { CLASSES, classesFor } from "@/lib/users";

export default async function BiblioEnseignant() {
  const user = await requireUser(["enseignant", "admin"]);
  const classes = classesFor(user);
  const mine = user.classId ? CLASSES[user.classId]?.level : undefined;
  const sections = [
    { level: "primaire" as const, title: "Primaire (1P–8P)" },
    { level: "co" as const, title: "Cycle d'orientation (9e–11e)" },
  ].sort((a, b) => (a.level === mine ? -1 : b.level === mine ? 1 : 0));
  return (
    <Shell user={user} active="/enseignant/bibliotheque">
      <div className="stack" style={{ gap: 6 }}>
        <h1>Bibliothèque</h1>
        <p className="muted">
          {booksFor("primaire").length + booksFor("co").length} livres. Avec « ➤ Partager », envoyez un livre à toute la classe ou à un élève, maintenant ou à une date choisie.
        </p>
      </div>
      {sections.map((s) => (
        <section key={s.level} className="card stack">
          <h2>{s.title}</h2>
          <Library books={booksFor(s.level)} classes={classes} />
        </section>
      ))}
      <section className="card stack">
        <h2>Rechercher dans les sources</h2>
        <LibrarySearch />
      </section>
    </Shell>
  );
}
