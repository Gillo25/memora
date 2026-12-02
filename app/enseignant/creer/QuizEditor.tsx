"use client";

import type { Quiz } from "@/lib/quiz";

const LETTERS = "ABCDE";

/** Aperçu et modification d'un quiz : l'enseignant relit, corrige une question ou change la bonne réponse. */
export default function QuizEditor({ quiz, onChange, editing }: { quiz: Quiz; onChange: (q: Quiz) => void; editing: boolean }) {
  const setQ = (i: number, patch: Partial<Quiz["questions"][number]>) =>
    onChange({ ...quiz, questions: quiz.questions.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  if (!editing) {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div>
          <h3 style={{ fontSize: 20 }}>{quiz.title}</h3>
          {quiz.consigne && <p className="muted">{quiz.consigne}</p>}
        </div>
        <ol className="quiz-preview">
          {quiz.questions.map((x, i) => (
            <li key={i}>
              <strong>{x.q}</strong>
              <ul>
                {x.choices.map((c, k) => (
                  <li key={k} className={k === x.answer ? "is-answer" : ""}>
                    <span className="quiz-letter">{LETTERS[k]}</span> {c} {k === x.answer && <span className="quiz-good">✓ bonne réponse</span>}
                  </li>
                ))}
              </ul>
              {x.explain && <p className="small muted">💡 {x.explain}</p>}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span>Titre</span>
        <input value={quiz.title} onChange={(e) => onChange({ ...quiz, title: e.target.value })} maxLength={160} />
      </label>
      <label className="field">
        <span>Consigne pour les élèves</span>
        <input value={quiz.consigne} onChange={(e) => onChange({ ...quiz, consigne: e.target.value })} maxLength={400} />
      </label>
      {quiz.questions.map((x, i) => (
        <fieldset key={i} className="quiz-edit">
          <legend>Question {i + 1}</legend>
          <textarea rows={2} aria-label={`Question ${i + 1}`} value={x.q} onChange={(e) => setQ(i, { q: e.target.value })} />
          {x.choices.map((c, k) => (
            <div key={k} className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
              <input type="radio" name={`bonne-${i}`} aria-label={`Bonne réponse : ${LETTERS[k]}`} checked={x.answer === k} onChange={() => setQ(i, { answer: k })} />
              <span className="quiz-letter">{LETTERS[k]}</span>
              <input style={{ flex: 1 }} aria-label={`Réponse ${LETTERS[k]}`} value={c} onChange={(e) => setQ(i, { choices: x.choices.map((v, j) => (j === k ? e.target.value : v)) })} />
            </div>
          ))}
          <input aria-label="Explication" placeholder="Explication montrée à l'élève après le quiz" value={x.explain} onChange={(e) => setQ(i, { explain: e.target.value })} />
          <div className="row" style={{ gap: 8 }}>
            {x.choices.length < 5 && <button type="button" className="btn ghost sm" onClick={() => setQ(i, { choices: [...x.choices, ""] })}>+ Réponse</button>}
            {x.choices.length > 2 && (
              <button type="button" className="btn ghost sm" onClick={() => setQ(i, { choices: x.choices.slice(0, -1), answer: Math.min(x.answer, x.choices.length - 2) })}>− Réponse</button>
            )}
            {quiz.questions.length > 1 && (
              <button type="button" className="btn ghost sm upload-remove" onClick={() => onChange({ ...quiz, questions: quiz.questions.filter((_, j) => j !== i) })}>Supprimer la question</button>
            )}
          </div>
        </fieldset>
      ))}
      {quiz.questions.length < 20 && (
        <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }}
          onClick={() => onChange({ ...quiz, questions: [...quiz.questions, { q: "", choices: ["", "", "", ""], answer: 0, explain: "" }] })}>
          + Ajouter une question
        </button>
      )}
      <p className="small muted">Le bouton rond indique la bonne réponse.</p>
    </div>
  );
}
