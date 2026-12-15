"use client";

import { useEffect, useState } from "react";
import Markdown from "@/components/Markdown";
import { useStream } from "@/components/useStream";
import SharePanel, { type ShareClass } from "@/components/SharePanel";
import QuizEditor from "./QuizEditor";
import type { Quiz } from "@/lib/quiz";

/** Version élève : on retire le corrigé réservé à l'enseignant (à partir de son titre, pas du premier « --- »). */
function forStudents(md: string) {
  const lines = md.split("\n");
  const h = lines.findIndex((l) => /corrig/i.test(l) && /^\s*(#{1,6}\s|\*\*|corrig)/i.test(l));
  if (h < 0) return md.trim();
  let cut = h;
  while (cut > 0 && (!lines[cut - 1].trim() || /^\s*-{3,}\s*$/.test(lines[cut - 1]))) cut--;
  return lines.slice(0, cut).join("\n").trim();
}

type Item = { page: string; title: string; source: string; subject: string; levels: string[] };

const TYPES = [
  { id: "exercices", label: "Exercices" },
  { id: "quiz", label: "Quiz" },
  { id: "fiche", label: "Fiche de révision" },
  { id: "questions", label: "Questions de lecture" },
];

export default function Generator({ catalog, defaultLevel, classes }: { catalog: Item[]; defaultLevel: "primaire" | "co"; classes: ShareClass[] }) {
  const [level, setLevel] = useState<"primaire" | "co">(defaultLevel);
  const [type, setType] = useState("exercices");
  const options = catalog.filter((b) => b.levels.includes(level));
  const [choice, setChoice] = useState(`${options[0]?.source}|${options[0]?.page}`);
  const [custom, setCustom] = useState("");
  const [consigne, setConsigne] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const { run, loading } = useStream();
  const [editing, setEditing] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [count, setCount] = useState(8);
  // Pré-remplissage depuis le suivi de classe (?livre=…&type=…&consigne=…)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const book = catalog.find((b) => b.page === q.get("livre"));
    if (book) {
      if (!book.levels.includes(level)) setLevel(book.levels[0] as "primaire" | "co");
      setChoice(`${book.source}|${book.page}`);
    }
    const t = q.get("type");
    if (t && TYPES.some((x) => x.id === t)) setType(t);
    const c = q.get("consigne");
    if (c) setConsigne(c.slice(0, 300));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const isQuiz = type === "quiz";
  const busy = loading || quizLoading;
  const resourceTitle = custom.trim() || options.find((b) => `${b.source}|${b.page}` === choice)?.title || "";

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOutput("");
    setQuiz(null);
    setEditing(false);
    const [source, page] = custom.trim() ? ["vikidia", custom.trim()] : choice.split("|");
    if (isQuiz) {
      // Quiz interactif : l'IA renvoie des questions structurées (questions, réponses, bonne réponse)
      setQuizLoading(true);
      try {
        const res = await fetch("/api/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source, page, level, consigne, count }) });
        if (!res.ok) throw new Error((await res.text()) || "La génération a échoué.");
        setQuiz((await res.json()).quiz);
      } catch (err) {
        setError(err instanceof Error ? err.message : "La génération a échoué.");
      } finally {
        setQuizLoading(false);
      }
      return;
    }
    const res = await run("/api/exercices", { source, page, level, type, consigne }, setOutput);
    if (!res.ok && res.error) setError(res.error);
  }

  return (
    <div className="reader">
      <form className="card stack" style={{ flex: "1 1 340px" }} onSubmit={generate}>
        <div className="field">
          <span style={{ fontWeight: 600, fontSize: 15 }}>Niveau</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={level === "primaire"} onClick={() => { setLevel("primaire"); const o = catalog.find((b) => b.levels.includes("primaire")); if (o) setChoice(`${o.source}|${o.page}`); }}>Primaire</button>
            <button type="button" className="pill" aria-pressed={level === "co"} onClick={() => { setLevel("co"); const o = catalog.find((b) => b.levels.includes("co")); if (o) setChoice(`${o.source}|${o.page}`); }}>Cycle d'orientation</button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="ressource">Ressource de la bibliothèque</label>
          <select id="ressource" value={choice} onChange={(e) => setChoice(e.target.value)} disabled={!!custom.trim()}>
            {options.map((b) => <option key={b.page} value={`${b.source}|${b.page}`}>{b.subject} · {b.title}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="autre">Ou un autre sujet (article Vikidia)</label>
          <input id="autre" type="text" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="ex. Château de Chillon" />
        </div>
        <div className="field">
          <span style={{ fontWeight: 600, fontSize: 15 }}>Type d'activité</span>
          <div className="row" style={{ gap: 8 }}>
            {TYPES.map((t) => <button key={t.id} type="button" className="pill" aria-pressed={type === t.id} onClick={() => { setType(t.id); setOutput(""); setQuiz(null); setEditing(false); }}>{t.label}{t.id === "quiz" ? " interactif" : ""}</button>)}
          </div>
        </div>
        {isQuiz && (
          <div className="field">
            <label htmlFor="nb">Nombre de questions</label>
            <select id="nb" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[5, 8, 10, 12, 15].map((n) => <option key={n} value={n}>{n} questions</option>)}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor="consigne">Précision (facultatif)</label>
          <input id="consigne" type="text" value={consigne} onChange={(e) => setConsigne(e.target.value)} maxLength={300} placeholder="ex. pour des élèves en difficulté de lecture" />
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Génération…" : isQuiz ? "Générer le quiz" : "Générer"}</button>
      </form>
      {isQuiz ? (
      <section className="card stack" style={{ flex: "2 1 460px" }} aria-live="polite">
        <h2 style={{ fontSize: 21 }}>Quiz interactif</h2>
        {quizLoading && <p className="muted">L'IA prépare les questions… (quelques secondes)</p>}
        {quiz && (
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={!editing} onClick={() => setEditing(false)}>Aperçu</button>
            <button type="button" className="pill" aria-pressed={editing} onClick={() => setEditing(true)}>Modifier</button>
          </div>
        )}
        {quiz ? (
          <QuizEditor quiz={quiz} onChange={setQuiz} editing={editing} />
        ) : !quizLoading && (
          <div className="stack" style={{ gap: 10 }}>
            <p className="muted">Les élèves répondent directement dans Memora. La note est calculée automatiquement et vous voyez les résultats de la classe.</p>
            <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }}
              onClick={() => { setQuiz({ title: `Quiz : ${resourceTitle}`, consigne: "Lis le texte, puis choisis la bonne réponse.", questions: [{ q: "", choices: ["", "", "", ""], answer: 0, explain: "" }] }); setEditing(true); }}>
              ✏️ Créer le quiz moi-même, sans l'IA
            </button>
          </div>
        )}
        {quiz && (
          <div className="card stack" style={{ background: "var(--bg)", border: "1px solid var(--line)", padding: 18, gap: 10 }}>
            <h3 style={{ fontSize: 19 }}>Partager le quiz</h3>
            <p className="small muted">Les élèves le font dans « Mes devoirs ». Les bonnes réponses ne leur sont montrées qu'après avoir validé.</p>
            <SharePanel kind="quiz" title={quiz.title} quiz={quiz} classes={classes} />
          </div>
        )}
      </section>
      ) : (
      <section className="card stack" style={{ flex: "2 1 460px" }} aria-live="polite">
        <div className="row between">
          <h2 style={{ fontSize: 21 }}>Proposition de l'IA</h2>
          {output && !loading && (
            <button type="button" className="btn ghost sm" onClick={() => navigator.clipboard.writeText(output)}>Copier</button>
          )}
        </div>
        {output && !loading && (
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={!editing} onClick={() => setEditing(false)}>Aperçu</button>
            <button type="button" className="pill" aria-pressed={editing} onClick={() => setEditing(true)}>Modifier</button>
          </div>
        )}
        {output && editing ? (
          <textarea aria-label="Modifier l'activité" rows={16} value={output} onChange={(e) => setOutput(e.target.value)} />
        ) : output ? (
          <Markdown text={output} />
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            <p className="muted">Le contenu généré apparaîtra ici. Il est basé uniquement sur le texte de la ressource choisie.</p>
            <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }}
              onClick={() => { setOutput(`## ${TYPES.find((t) => t.id === type)?.label ?? "Activité"} : ${options.find((b) => `${b.source}|${b.page}` === choice)?.title ?? ""}\n\nConsigne : \n\n1. \n2. \n3. `); setEditing(true); }}>
              ✏️ Rédiger moi-même, sans l'IA
            </button>
          </div>
        )}
        {output && !loading && (
          <div className="card stack" style={{ background: "var(--bg)", border: "1px solid var(--line)", padding: 18, gap: 10 }}>
            <h3 style={{ fontSize: 19 }}>Partager avec les élèves</h3>
            <p className="small muted">Les élèves la retrouvent dans « Mes devoirs ». Le corrigé réservé à l'enseignant n'est pas envoyé.</p>
            <SharePanel
              kind="activite"
              title={`${TYPES.find((t) => t.id === type)?.label ?? "Activité"} · ${custom.trim() || options.find((b) => `${b.source}|${b.page}` === choice)?.title || "Activité"}`}
              content={forStudents(output)}
              classes={classes}
            />
          </div>
        )}
      </section>
      )}
    </div>
  );
}
