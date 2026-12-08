import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { readToken } from "@/lib/session";
import { classesFor, getAccount } from "@/lib/directory";
import { isSource } from "@/lib/sources";
import { saveShare, deleteShare, getShare, type Share } from "@/lib/shares";
import { cleanQuiz } from "@/lib/quiz";
import { moderationError } from "@/lib/moderation";

async function teacher() {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return null;
  return user;
}

/** Partager une activité ou un livre avec une classe ou un élève, maintenant ou plus tard. */
export async function POST(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const body = await req.json().catch(() => null);

  const kind = body?.kind === "livre" ? "livre" : body?.kind === "activite" ? "activite" : body?.kind === "quiz" ? "quiz" : null;
  if (!kind) return new Response("Type de partage inconnu.", { status: 400 });
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
  if (!title) return new Response("Il manque un titre.", { status: 400 });

  // Destinataire : seulement une classe de l'enseignant, ou un élève de cette classe
  const classes = await classesFor(user);
  let target: Share["target"];
  let targetLabel: string;
  if (body?.target?.type === "classe") {
    const c = classes.find((x) => x.id === body.target.classId);
    if (!c) return new Response("Classe non autorisée.", { status: 403 });
    target = { type: "classe", classId: c.id };
    targetLabel = `Classe ${c.label}`;
  } else if (body?.target?.type === "eleve") {
    const c = classes.find((x) => x.students.some((s) => s.id === body.target.userId));
    if (!c) return new Response("Élève non autorisé.", { status: 403 });
    target = { type: "eleve", userId: body.target.userId };
    targetLabel = `${(await getAccount(body.target.userId))?.name ?? body.target.userId} (${c.label})`;
  } else {
    return new Response("Choisis une classe ou un élève.", { status: 400 });
  }

  // Date de publication : maintenant, ou une date future (90 jours maximum)
  let publishAt = new Date();
  if (typeof body?.publishAt === "string" && body.publishAt) {
    const d = new Date(body.publishAt);
    if (Number.isNaN(d.getTime())) return new Response("Date invalide.", { status: 400 });
    if (d.getTime() > Date.now() + 90 * 24 * 3600 * 1000) return new Response("Date trop lointaine (90 jours maximum).", { status: 400 });
    if (d.getTime() > Date.now()) publishAt = d;
  }

  // Date de fin (facultative) : après le début, un an maximum
  let dueAt: string | undefined;
  if (typeof body?.dueAt === "string" && body.dueAt) {
    const d = new Date(body.dueAt);
    if (Number.isNaN(d.getTime())) return new Response("Date de fin invalide.", { status: 400 });
    if (d.getTime() <= publishAt.getTime()) return new Response("La date de fin doit être après la date de début.", { status: 400 });
    if (d.getTime() > Date.now() + 366 * 24 * 3600 * 1000) return new Response("Date de fin trop lointaine (un an maximum).", { status: 400 });
    dueAt = d.toISOString();
  }

  const share: Share = {
    id: randomUUID(),
    kind,
    title,
    target,
    targetLabel,
    note: typeof body?.note === "string" ? body.note.trim().slice(0, 500) || undefined : undefined,
    teacherId: user.id,
    teacherName: user.name,
    publishAt: publishAt.toISOString(),
    dueAt,
    createdAt: new Date().toISOString(),
  };

  if (kind === "quiz") {
    const quiz = cleanQuiz(body?.quiz);
    if (!quiz) return new Response("Le quiz est incomplet : chaque question doit avoir au moins 2 réponses et une bonne réponse.", { status: 400 });
    share.quiz = quiz;
    share.anonymous = body?.anonymous === true;
  } else if (kind === "activite") {
    const content = typeof body?.content === "string" ? body.content.trim().slice(0, 20_000) : "";
    if (!content) return new Response("L'activité est vide.", { status: 400 });
    share.content = content;
  } else {
    const b = body?.book;
    if (!b || typeof b.source !== "string" || !isSource(b.source) || typeof b.page !== "string") {
      return new Response("Livre invalide.", { status: 400 });
    }
    share.book = { source: b.source, page: b.page.slice(0, 200), title: String(b.title ?? title).slice(0, 160), subject: String(b.subject ?? "").slice(0, 60) };
  }

  // Filtre de langage : rien d'insultant ne part vers les élèves
  const bad = moderationError(
    share.title,
    share.note,
    share.content,
    share.quiz?.title,
    share.quiz?.consigne,
    ...(share.quiz?.questions.flatMap((q) => [q.q, q.explain, ...q.choices]) ?? []),
  );
  if (bad) return new Response(bad, { status: 400 });

  try {
    await saveShare(share);
  } catch (e) {
    console.error("partage", e);
    return new Response("Le partage n'a pas pu être enregistré.", { status: 500 });
  }
  return Response.json({ share });
}

/** Annuler un partage (l'enseignant qui l'a créé, ou l'admin). */
export async function DELETE(req: Request) {
  const user = await teacher();
  if (!user) return new Response("Réservé aux enseignants.", { status: 403 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const share = await getShare(id);
  if (!share) return new Response("Partage introuvable.", { status: 404 });
  if (user.role !== "admin" && share.teacherId !== user.id) return new Response("Non autorisé.", { status: 403 });
  await deleteShare(id);
  return Response.json({ ok: true });
}
