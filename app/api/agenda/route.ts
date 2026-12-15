import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { readToken } from "@/lib/session";
import { classesFor } from "@/lib/directory";
import { moderationError } from "@/lib/moderation";
import { saveNote, deleteNote, getNote, type AgendaNote } from "@/lib/agenda";

async function teacher() {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return null;
  return user;
}

/** Ajouter une entrée au calendrier : personnelle, ou partagée avec une classe. */
export async function POST(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const body = await req.json().catch(() => null);

  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!title) return new Response("Il manque un titre.", { status: 400 });
  const details = typeof body?.details === "string" ? body.details.trim().slice(0, 400) || undefined : undefined;
  const date = typeof body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : "";
  if (!date || Number.isNaN(new Date(`${date}T12:00:00Z`).getTime())) return new Response("Date invalide.", { status: 400 });
  const time = typeof body?.time === "string" && /^\d{2}:\d{2}$/.test(body.time) ? body.time : undefined;
  const category: AgendaNote["category"] = body?.category === "evenement" ? "evenement" : body?.category === "rappel" ? "rappel" : "echeance";
  const visibility: AgendaNote["visibility"] = body?.visibility === "classe" ? "classe" : "perso";

  const note: AgendaNote = { id: randomUUID(), title, details, date, time, category, visibility, teacherId: user.id, teacherName: user.name, createdAt: new Date().toISOString() };

  if (visibility === "classe") {
    const classes = await classesFor(user);
    const c = classes.find((x) => x.id === body?.classId) ?? (classes.length === 1 ? classes[0] : undefined);
    if (!c) return new Response("Choisissez une de vos classes.", { status: 403 });
    note.classId = c.id;
    note.classLabel = c.label;
    const bad = moderationError(title, details);
    if (bad) return new Response(bad, { status: 400 });
  }

  await saveNote(note);
  return Response.json(note);
}

/** Supprimer une de ses entrées (l'admin peut tout supprimer). */
export async function DELETE(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const note = await getNote(id);
  if (!note) return new Response("Entrée introuvable.", { status: 404 });
  if (user.role !== "admin" && note.teacherId !== user.id) return new Response("Ce n'est pas votre entrée.", { status: 403 });
  await deleteNote(id);
  return new Response(null, { status: 204 });
}
