"use client";

import { useState } from "react";
import Markdown from "@/components/Markdown";
import { useStream } from "@/components/useStream";
import SharePanel, { type ShareClass } from "@/components/SharePanel";

/** Version élève : on retire le corrigé réservé à l'enseignant. */
function forStudents(md: string) {
  const i = md.search(/\n-{3,}\s*\n[\s\S]*corrig/i);
  return (i >= 0 ? md.slice(0, i) : md).trim();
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

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOutput("");
    const [source, page] = custom.trim() ? ["vikidia", custom.trim()] : choice.split("|");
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
            {TYPES.map((t) => <button key={t.id} type="button" className="pill" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.label}</button>)}
          </div>
        </div>
        <div className="field">
          <label htmlFor="consigne">Précision (facultatif)</label>
          <input id="consigne" type="text" value={consigne} onChange={(e) => setConsigne(e.target.value)} maxLength={300} placeholder="ex. pour des élèves en difficulté de lecture" />
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={loading}>{loading ? "Génération…" : "Générer"}</button>
      </form>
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
    </div>
  );
}
