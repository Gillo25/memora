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
      <div className="stack" style={{ gap: 4 }}>
        <span className="kicker">{level === "primaire" ? `Bonjour ${first} 👋` : `Salut ${first} 👋`} · {user.classLabel}</span>
        <h1>Ma bibliothèque</h1>
        <p className="muted">Des livres choisis pour ton niveau. Ouvre-en un : ton assistant t'aide pendant la lecture.</p>
      </div>
      <LibrarySearch defaultSource="vikidia" compact />
      <Bookshelf books={booksFor(level)} />
    </Shell>
  );
}
