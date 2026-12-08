import { currentUser } from "@/lib/session";
import { getPdfBook, canOpen, streamFile } from "@/lib/pdfbooks";

/** Ouvre le PDF, seulement pour les personnes autorisées (élèves de la classe, enseignant, admin). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Connecte-toi pour ouvrir ce livre.", { status: 401 });
  const { id } = await params;
  const book = await getPdfBook(id);
  if (!book || !canOpen(user, book) || !book.fileId) return new Response("Livre introuvable.", { status: 404 });
  return new Response(streamFile(book), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${encodeURIComponent(book.title)}.pdf"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
