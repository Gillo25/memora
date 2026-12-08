import Link from "next/link";
import { safeText } from "@/lib/moderation";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import QuizPlayer from "@/components/QuizPlayer";
import { requireUser } from "@/lib/session";
import { getShare } from "@/lib/shares";
import { publicQuiz, resultOf, whoKey, gradeQuiz } from "@/lib/quiz";

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["eleve"]);
  const { id } = await params;
  const share = await getShare(id).catch(() => null);
  const visible =
    share &&
    share.kind === "quiz" &&
    share.quiz &&
    share.publishAt <= new Date().toISOString() &&
    (share.target.type === "classe" ? share.target.classId === user.classId : share.target.userId === user.id);
  if (!visible || !share?.quiz) notFound();

  const prev = await resultOf(share.id, whoKey(share.id, user.id, !!share.anonymous)).catch(() => null);
  const done = prev ? { answers: prev.answers, graded: gradeQuiz(share.quiz, prev.answers) } : undefined;
  const q = publicQuiz(share.quiz);
  return (
    <Shell user={user} active="/eleve/devoirs">
      <Link href="/eleve/devoirs">← Mes devoirs</Link>
      <div className="stack" style={{ gap: 4 }}>
        <span className="kicker">Quiz de {share.teacherName}</span>
        <h1>{q.title}</h1>
        {q.consigne && <p className="muted">{q.consigne}</p>}
        {safeText(share.note) && <p className="todo-note">« {safeText(share.note)} »</p>}
      </div>
      <QuizPlayer shareId={share.id} quiz={q} anonymous={!!share.anonymous} done={done} />
    </Shell>
  );
}
