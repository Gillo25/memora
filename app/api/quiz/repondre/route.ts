import { currentUser } from "@/lib/session";
import { getShare } from "@/lib/shares";
import { gradeQuiz, saveResult, resultOf, whoKey } from "@/lib/quiz";

/** L'élève envoie ses réponses : la note est calculée ici, sur le serveur, puis enregistrée (une seule tentative). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || user.role !== "eleve") return new Response("Réservé aux élèves.", { status: 403 });
  const body = await req.json().catch(() => null);
  const share = typeof body?.shareId === "string" ? await getShare(body.shareId) : null;
  const visible =
    share &&
    share.kind === "quiz" &&
    share.quiz &&
    share.publishAt <= new Date().toISOString() &&
    (share.target.type === "classe" ? share.target.classId === user.classId : share.target.userId === user.id);
  if (!visible || !share?.quiz) return new Response("Quiz introuvable.", { status: 404 });

  const n = share.quiz.questions.length;
  const answers = Array.isArray(body?.answers) ? body.answers.slice(0, n).map((a: unknown) => (Number.isInteger(a) ? Number(a) : -1)) : [];
  if (answers.length !== n || answers.some((a: number) => a < 0)) return new Response("Réponds à toutes les questions.", { status: 400 });

  const who = whoKey(share.id, user.id, !!share.anonymous);
  if (await resultOf(share.id, who)) return new Response("Tu as déjà fait ce quiz.", { status: 409 });

  const graded = gradeQuiz(share.quiz, answers);
  await saveResult({
    shareId: share.id,
    who,
    ...(share.anonymous ? {} : { studentId: user.id, name: user.name }),
    answers,
    score: graded.score,
    total: graded.total,
    submittedAt: new Date().toISOString(),
  });
  return Response.json(graded);
}
