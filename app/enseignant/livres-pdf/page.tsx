import Shell from "@/components/Shell";
import PdfUploader from "./PdfUploader";
import PdfList from "./PdfList";
import { requireUser } from "@/lib/session";
import { classesFor } from "@/lib/directory";
import { pdfBooksByTeacher, persistent } from "@/lib/pdfbooks";

export default async function LivresPdfPage() {
  const user = await requireUser(["enseignant", "admin"]);
  const classes = await classesFor(user);
  const books = await pdfBooksByTeacher(user).catch(() => []);
  return (
    <Shell user={user} active="/enseignant/livres-pdf">
      <div className="stack" style={{ gap: 6 }}>
        <h1>Mes livres PDF</h1>
        <p className="muted">Ajoutez un livre ou des fiches que vous avez scannés. Seuls les élèves de la classe choisie peuvent les ouvrir.</p>
      </div>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Ajouter un livre scanné</h2>
        <PdfUploader classes={classes.map((c) => ({ id: c.id, label: c.label, students: c.students.length }))} enabled={persistent} />
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Livres envoyés ({books.length})</h2>
        <PdfList books={books} canDelete />
      </section>
      <p className="small muted">Pensez aux droits d'auteur : partagez uniquement des documents que l'école a le droit de diffuser à ses élèves.</p>
    </Shell>
  );
}
