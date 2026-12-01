import Bookshelf from "./Bookshelf";
import { getCovers, coverFor } from "@/lib/covers";
import type { Book } from "@/lib/catalog";

/** Étagère avec les vraies couvertures (image principale de chaque article). */
export default async function Library({ books }: { books: Book[] }) {
  const covers = await getCovers(books);
  return (
    <div className="stack">
      <Bookshelf books={books.map((b) => ({ ...b, cover: coverFor(covers, b.source, b.page)?.url }))} />
      {Object.keys(covers).length > 0 && (
        <p className="small muted">Images des couvertures : Vikidia et Wikimedia Commons. L'auteur et la licence de chaque image sont indiqués dans le livre.</p>
      )}
    </div>
  );
}
