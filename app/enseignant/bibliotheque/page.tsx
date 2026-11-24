import Shell from "@/components/Shell";
import Bookshelf from "@/components/Bookshelf";
import LibrarySearch from "@/components/LibrarySearch";
import { requireUser } from "@/lib/session";
import { booksFor } from "@/lib/catalog";

export default async function BiblioEnseignant() {
  const user = await requireUser(["enseignant", "admin"]);
  return (
    <Shell user={user} active="/enseignant/bibliotheque">
      <h1>Bibliothèque</h1>
      <section className="card stack">
        <h2>Primaire (1P–8P)</h2>
        <Bookshelf books={booksFor("primaire")} />
      </section>
      <section className="card stack">
        <h2>Cycle d'orientation (9e–11e)</h2>
        <Bookshelf books={booksFor("co")} />
      </section>
      <section className="card stack">
        <h2>Rechercher dans les sources</h2>
        <LibrarySearch />
      </section>
    </Shell>
  );
}
