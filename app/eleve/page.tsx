import Shell from "@/components/Shell";
import Bookshelf from "@/components/Bookshelf";
import LibrarySearch from "@/components/LibrarySearch";
import { requireUser } from "@/lib/session";
import { booksFor } from "@/lib/catalog";

export default async function ElevePage() {
  const user = await requireUser(["eleve"]);
  const level = user.level ?? "primaire";
  const first = user.name.split(" ")[0];
  return (
    <Shell user={user} active="/eleve">
      <div>
        <h1>{level === "primaire" ? `Bonjour ${first} !` : `Salut ${first}`}</h1>
        <p className="muted">{user.classLabel}</p>
      </div>
      <section className="card stack">
        <h2>Ma bibliothèque</h2>
        <p className="muted">Des livres choisis pour ton niveau. Ouvre-en un : ton assistant t'aide pendant la lecture.</p>
        <Bookshelf books={booksFor(level)} />
      </section>
      <section className="card stack">
        <h2>Chercher un autre sujet</h2>
        <LibrarySearch defaultSource="vikidia" />
      </section>
    </Shell>
  );
}
