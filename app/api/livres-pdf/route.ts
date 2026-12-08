import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { readToken } from "@/lib/session";
import { classesFor } from "@/lib/directory";
import { moderationError } from "@/lib/moderation";
import { PDF_FOLDER, savePdfBook, getPdfBook, deletePdfBook, fileExists } from "@/lib/pdfbooks";

async function teacher() {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return null;
  return user;
}

/** Enregistre un livre PDF une fois le fichier envoyé. */
export async function POST(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
  if (!title) return new Response("Il manque un titre.", { status: 400 });
  const subject = typeof body?.subject === "string" ? body.subject.slice(0, 40) : "Autre";
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 300) : "";
  const pathname = typeof body?.pathname === "string" ? body.pathname : "";

  const bad = moderationError(title, note);
  if (bad) return new Response(bad, { status: 400 });
  const c = (await classesFor(user)).find((x) => x.id === body?.classId);
  if (!c) return new Response("Classe non autorisée.", { status: 403 });
  if (!pathname.startsWith(`${PDF_FOLDER}${c.id}/`)) return new Response("Fichier non autorisé.", { status: 403 });
  const file = await fileExists(pathname);
  if (!file) return new Response("Le fichier n'a pas été trouvé. Réessayez l'envoi.", { status: 400 });

  const book = {
    id: randomUUID(),
    title,
    subject,
    note: note || undefined,
    classId: c.id,
    classLabel: c.label,
    teacherId: user.id,
    teacherName: user.name,
    pathname,
    size: file.size,
    createdAt: new Date().toISOString(),
  };
  await savePdfBook(book);
  return Response.json(book);
}

/** Retire un livre PDF (fichier compris). */
export async function DELETE(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const book = await getPdfBook(id);
  if (!book) return new Response("Livre introuvable.", { status: 404 });
  if (user.role !== "admin" && book.teacherId !== user.id) return new Response("Ce livre n'est pas à vous.", { status: 403 });
  await deletePdfBook(book);
  return new Response(null, { status: 204 });
}
