import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import LiveRefresh from "@/components/LiveRefresh";
import { requireUser } from "@/lib/session";
import { getShare } from "@/lib/shares";
import { classesFor } from "@/lib/directory";
import { resultsFor } from "@/lib/quiz";

const LETTERS = "ABCDE";
const fmt = (iso: string) => new Date(iso).toLocaleString("fr-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });

/** Résultats d'un quiz pour l'enseignant : moyenne, questions difficiles, et notes par élève (si le quiz n'est pas anonyme). */
export default async function QuizResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["enseignant", "admin"]);
  const { id } = await params;
  const share = await getShare(id).catch(() => null);
  if (!share || share.kind !== "quiz" || !share.quiz || (user.role !== "admin" && share.teacherId !== user.id)) notFound();
  const quiz = share.quiz;
  const results = (await resultsFor(share.id).catch(() => [])).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  // Élèves concernés
  const classes = await classesFor(user);
  const students =
    share.target.type === "classe"
      ? classes.find((c) => c.id === (share.target as { classId: string }).classId)?.students ?? []
      : classes.flatMap((c) => c.students).filter((s) => s.id === (share.target as { userId: string }).userId);
  const total = quiz.questions.length;
  const avg = results.length ? results.reduce((a, r) => a + r.score, 0) / results.length : 0;
  const perQuestion = quiz.questions.map((q, i) => {
    const ok = results.filter((r) => r.answers[i] === q.answer).length;
    const counts = q.choices.map((_, k) => results.filter((r) => r.answers[i] === k).length);
    return { q, i, pct: results.length ? Math.round((ok / results.length) * 100) : 0, counts };
  });
  const hardest = [...perQuestion].filter(() => results.length).sort((a, b) => a.pct - b.pct).slice(0, 3).filter((x) => x.pct < 70);
  const doneIds = new Set(results.map((r) => r.studentId).filter(Boolean));
  const missing = share.anonymous ? [] : students.filter((s) => !doneIds.has(s.id));
  const buckets = Array.from({ length: total + 1 }, (_, k) => results.filter((r) => r.score === k).length);

  return (
    <Shell user={user} active="/enseignant/partages">
      <LiveRefresh url={`/api/quiz/resultats?id=${share.id}`} />
      <Link href="/enseignant/partages">← Mes partages</Link>
      <div className="stack" style={{ gap: 4 }}>
        <span className="kicker">Quiz · {share.targetLabel} · {share.anonymous ? "résultats anonymes" : "résultats avec les noms"}</span>
        <h1>{quiz.title}</h1>
      </div>

      <div className="stats">
        <div className="soft"><strong style={{ fontSize: 26 }}>{results.length} / {share.anonymous ? students.length || "?" : students.length}</strong><p className="small muted">élèves ont répondu</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{results.length ? `${avg.toFixed(1)} / ${total}` : "–"}</strong><p className="small muted">moyenne</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{results.length ? `${Math.round((avg / total) * 100)} %` : "–"}</strong><p className="small muted">de bonnes réponses</p></div>
      </div>

      {!results.length && <p className="muted">Aucun élève n'a encore répondu. Cette page se met à jour toute seule.</p>}

      {hardest.length > 0 && (
        <section className="card stack">
          <h2 style={{ fontSize: 21 }}>À revoir en classe</h2>
          <ul className="share-list">
            {hardest.map((h) => (
              <li key={h.i}><span className="grow"><strong>Question {h.i + 1}</strong> · {h.q.q}</span><span className="badge" style={{ background: "var(--warn-bg)", color: "var(--warn-ink)" }}>{h.pct} % de réussite</span></li>
            ))}
          </ul>
        </section>
      )}

      {!share.anonymous && results.length + missing.length > 0 && (
        <section className="card stack">
          <h2 style={{ fontSize: 21 }}>Notes des élèves</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="data">
              <thead><tr><th>Élève</th><th>Note</th><th>Rendu le</th></tr></thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.who}>
                    <td><strong>{r.name ?? r.studentId}</strong></td>
                    <td><span className="badge" style={r.score / r.total >= 0.5 ? { background: "var(--ok-bg)", color: "var(--ok-ink)" } : { background: "var(--warn-bg)", color: "var(--warn-ink)" }}>{r.score} / {r.total}</span></td>
                    <td className="small muted">{fmt(r.submittedAt)}</td>
                  </tr>
                ))}
                {missing.map((s) => (
                  <tr key={s.id}><td>{s.name}</td><td className="small muted">pas encore fait</td><td /></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {share.anonymous && results.length > 0 && (
        <section className="card stack">
          <h2 style={{ fontSize: 21 }}>Répartition des notes</h2>
          <p className="small muted">Quiz anonyme : vous ne voyez pas qui a obtenu quelle note.</p>
          <div className="quiz-hist">
            {buckets.map((c, k) => (
              <div key={k} className="quiz-hist-col">
                <span className="small">{c || ""}</span>
                <span className="bar" style={{ height: `${results.length ? (c / results.length) * 120 : 0}px` }} />
                <span className="small muted">{k}</span>
              </div>
            ))}
          </div>
          <p className="small muted">Note sur {total}</p>
        </section>
      )}

      <section className="card stack">
        <h2 style={{ fontSize: 21 }}>Réussite par question</h2>
        <ol className="quiz-preview">
          {perQuestion.map((p) => (
            <li key={p.i}>
              <div className="row between" style={{ flexWrap: "nowrap" }}><strong>{p.q.q}</strong>{results.length > 0 && <span className="badge">{p.pct} %</span>}</div>
              <ul>
                {p.q.choices.map((c, k) => (
                  <li key={k} className={k === p.q.answer ? "is-answer" : ""}>
                    <span className="quiz-letter">{LETTERS[k]}</span> {c}
                    {k === p.q.answer && <span className="quiz-good">✓</span>}
                    {results.length > 0 && <span className="small muted" style={{ marginLeft: "auto" }}>{p.counts[k]} élève{p.counts[k] > 1 ? "s" : ""}</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  );
}
