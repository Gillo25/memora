import { currentUser } from "@/lib/session";
import { getPdfBook, canOpen, openUrl, streamFile } from "@/lib/pdfbooks";

/** Ouvre le PDF, seulement pour les personnes autorisées (élèves de la classe, enseignant, admin). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Connecte-toi pour ouvrir ce livre.", { status: 401 });
  const { id } = await params;
  const book = await getPdfBook(id);
  if (!book || !canOpen(user, book)) return new Response("Livre introuvable.", { status: 404 });

  const url = await openUrl(book.pathname);
  if (url) return Response.redirect(url, 302);

  const file = await streamFile(book.pathname);
  if (!file || file.statusCode !== 200) return new Response("Fichier introuvable.", { status: 404 });
  return new Response(file.stream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${encodeURIComponent(book.title)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
