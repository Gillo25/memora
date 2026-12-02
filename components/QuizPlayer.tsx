"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicQuiz } from "@/lib/quiz";
import Mascot from "./Mascot";

type Graded = { score: number; total: number; detail: { given: number; answer: number; correct: boolean; explain: string }[] };
const LETTERS = "ABCDE";

/** L'élève répond question par question ; la note est calculée par le serveur à la fin. */
export default function QuizPlayer({ shareId, quiz, anonymous, done }: { shareId: string; quiz: PublicQuiz; anonymous: boolean; done?: { answers: number[]; graded: Graded } }) {
  const router = useRouter();
  const n = quiz.questions.length;
  const [answers, setAnswers] = useState<number[]>(done?.answers ?? Array(n).fill(-1));
  const [i, setI] = useState(0);
  const [result, setResult] = useState<Graded | null>(done?.graded ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Après le passage automatique à la question suivante, la souris est encore sur une réponse :
  // on n'affiche pas l'effet de survol tant qu'elle n'a pas bougé (sinon la réponse semble déjà cochée).
  const [fresh, setFresh] = useState(false);

  const answered = answers.filter((a) => a >= 0).length;

  async function submit() {
    setError("");
    if (answered < n) return setError(`Il te reste ${n - answered} question${n - answered > 1 ? "s" : ""} sans réponse.`);
    setBusy(true);
    try {
      const res = await fetch("/api/quiz/repondre", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shareId, answers }) });
      if (!res.ok) throw new Error((await res.text()) || "L'envoi a échoué.");
      setResult(await res.json());
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "L'envoi a échoué.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const pct = result.score / result.total;
    const msg = pct === 1 ? "Parfait, bravo !" : pct >= 0.75 ? "Très bien joué !" : pct >= 0.5 ? "Bien ! Regarde les corrections pour progresser." : "Courage ! Relis le texte et regarde les explications.";
    return (
      <div className="stack" style={{ gap: 18 }}>
        <section className="card quiz-score">
          <Mascot mood={pct >= 0.5 ? "happy" : "oops"} size={84} />
          <div className="stack" style={{ gap: 4 }}>
            <p className="kicker">Ton résultat</p>
            <p className="quiz-big">{result.score} / {result.total}</p>
            <p>{msg}</p>
            {anonymous && <p className="small muted">Ce quiz est anonyme : ton enseignant·e voit les résultats de la classe, mais pas ton nom.</p>}
          </div>
        </section>
        <section className="card stack">
          <h2 style={{ fontSize: 21 }}>Correction</h2>
          <ol className="quiz-preview">
            {quiz.questions.map((x, k) => {
              const d = result.detail[k];
              return (
                <li key={k}>
                  <strong>{d.correct ? "✅" : "❌"} {x.q}</strong>
                  <ul>
                    {x.choices.map((c, j) => (
                      <li key={j} className={j === d.answer ? "is-answer" : j === d.given ? "is-wrong" : ""}>
                        <span className="quiz-letter">{LETTERS[j]}</span> {c}
                        {j === d.answer && <span className="quiz-good">✓ bonne réponse</span>}
                        {j === d.given && j !== d.answer && <span className="quiz-bad">ta réponse</span>}
                      </li>
                    ))}
                  </ul>
                  {d.explain && <p className="small">💡 {d.explain}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  const x = quiz.questions[i];
  return (
    <section className={fresh ? "card stack quiz-play no-hover" : "card stack quiz-play"} style={{ gap: 16 }} onPointerMove={() => fresh && setFresh(false)}>
      <div className="row between">
        <span className="kicker">Question {i + 1} sur {n}</span>
        <span className="small muted">{answered} / {n} répondues</span>
      </div>
      <div className="quiz-progress" aria-hidden="true"><span style={{ width: `${(answered / n) * 100}%` }} /></div>
      <h2 style={{ fontSize: 22 }}>{x.q}</h2>
      <div className="quiz-choices" role="radiogroup" aria-label={`Réponses à la question ${i + 1}`}>
        {x.choices.map((c, k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={answers[i] === k}
            className={answers[i] === k ? "quiz-choice is-picked" : "quiz-choice"}
            onClick={() => {
              setAnswers(answers.map((a, j) => (j === i ? k : a)));
              if (i < n - 1)
                setTimeout(() => {
                  (document.activeElement as HTMLElement | null)?.blur();
                  setFresh(true);
                  setI(i + 1);
                }, 250);
            }}
          >
            <span className="quiz-letter">{LETTERS[k]}</span> {c}
          </button>
        ))}
      </div>
      <div className="quiz-dots" aria-label="Aller à une question">
        {quiz.questions.map((_, k) => (
          <button key={k} type="button" aria-label={`Question ${k + 1}${answers[k] >= 0 ? " (répondue)" : ""}`} aria-current={k === i}
            className={answers[k] >= 0 ? "dot is-done" : "dot"} onClick={() => setI(k)}>{k + 1}</button>
        ))}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="row between">
        <button type="button" className="btn ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>← Précédente</button>
        {i < n - 1 ? (
          <button type="button" className="btn ghost" onClick={() => setI(i + 1)}>Suivante →</button>
        ) : (
          <button type="button" className="btn" onClick={submit} disabled={busy}>{busy ? "Envoi…" : "Valider mes réponses"}</button>
        )}
      </div>
      {i < n - 1 && answered === n && (
        <button type="button" className="btn" onClick={submit} disabled={busy} style={{ alignSelf: "flex-end" }}>{busy ? "Envoi…" : "Valider mes réponses"}</button>
      )}
      <p className="small muted">Une seule tentative : vérifie tes réponses avant de valider. {anonymous ? "Ce quiz est anonyme." : ""}</p>
    </section>
  );
}
