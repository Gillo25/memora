"use client";

import { useRef, useState } from "react";
import Markdown from "@/components/Markdown";
import { useStream } from "@/components/useStream";

const SUBJECTS = ["", "Français", "Mathématiques", "Sciences", "Histoire", "Géographie", "Allemand", "Anglais"];

const MAX_IMAGES = 10;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 1_500_000; // par fichier (PDF ou texte)
const MAX_TOTAL_BYTES = 4_000_000; // tout l'envoi, limite du serveur

type Pic = { id: string; name: string; data: string };
type Doc = { id: string; name: string; size: number; mediaType: string; data: string; isText: boolean };

const uid = () => Math.random().toString(36).slice(2);
const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} Mo` : `${Math.max(1, Math.round(n / 1000))} Ko`);
const isTextFile = (f: File) => f.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(f.name);

async function shrink(file: File): Promise<string> {
  // Réduit la photo (max 1280 px) pour pouvoir en envoyer jusqu'à 10.
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
  </svg>
);

export default function ErrorHelper() {
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [pics, setPics] = useState<Pic[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const { run, loading } = useStream();
  const picInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);

  const totalBytes = pics.reduce((n, p) => n + p.data.length, 0) + docs.reduce((n, d) => n + d.data.length, 0);

  async function addPictures(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError("");
    const room = MAX_IMAGES - pics.length;
    if (files.length > room) setError(`Maximum ${MAX_IMAGES} images : ${files.length - Math.max(room, 0)} n'ont pas été ajoutées.`);
    const added: Pic[] = [];
    for (const f of files.slice(0, Math.max(room, 0))) {
      if (!f.type.startsWith("image/")) {
        setError(`« ${f.name} » n'est pas une image.`);
        continue;
      }
      try {
        added.push({ id: uid(), name: f.name, data: await shrink(f) });
      } catch {
        setError(`Impossible de lire « ${f.name} ».`);
      }
    }
    setPics((p) => [...p, ...added]);
  }

  async function addDocuments(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError("");
    const room = MAX_FILES - docs.length;
    if (files.length > room) setError(`Maximum ${MAX_FILES} fichiers : ${files.length - Math.max(room, 0)} n'ont pas été ajoutés.`);
    const added: Doc[] = [];
    for (const f of files.slice(0, Math.max(room, 0))) {
      const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
      const txt = isTextFile(f);
      if (!pdf && !txt) {
        setError(`« ${f.name} » : seuls les PDF et les fichiers texte (.txt) sont acceptés. Pour un document Word, enregistre-le en PDF.`);
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        setError(`« ${f.name} » est trop lourd (${kb(f.size)}, maximum ${kb(MAX_FILE_BYTES)}).`);
        continue;
      }
      try {
        const data = txt ? (await f.text()).slice(0, 20_000) : await readAsDataUrl(f);
        added.push({ id: uid(), name: f.name, size: f.size, mediaType: pdf ? "application/pdf" : "text/plain", data, isText: txt });
      } catch {
        setError(`Impossible de lire « ${f.name} ».`);
      }
    }
    setDocs((d) => [...d, ...added]);
  }

  async function analyse(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAnswer("");
    if (totalBytes > MAX_TOTAL_BYTES) {
      setError(`L'envoi est trop lourd (${kb(totalBytes)}, maximum ${kb(MAX_TOTAL_BYTES)}). Supprime une image ou un fichier.`);
      return;
    }
    const res = await run(
      "/api/erreurs",
      {
        text,
        subject,
        images: pics.map((p) => p.data),
        files: docs.map((d) => ({ name: d.name, mediaType: d.mediaType, data: d.data })),
      },
      setAnswer,
    );
    if (!res.ok && res.error) setError(res.error);
  }

  const nothing = !text.trim() && pics.length === 0 && docs.length === 0;

  return (
    <div className="reader">
      <form className="card stack" style={{ flex: "1 1 380px" }} onSubmit={analyse}>
        <div className="field">
          <label htmlFor="matiere">Matière</label>
          <select id="matiere" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s || "Choisir (facultatif)"}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="exercice">Mon exercice (questions et mes réponses)</label>
          <textarea id="exercice" rows={7} value={text} onChange={(e) => setText(e.target.value)} maxLength={6000}
            placeholder={"Exemple :\n1. Calcule 3/4 de 20. Ma réponse : 12\n2. Quelle est la cause de l'exode rural ? Ma réponse : les usines ferment."} />
        </div>

        {/* Photos */}
        <div className="field">
          <div className="row between">
            <span style={{ fontWeight: 600, fontSize: 15 }}>Photos de l'exercice</span>
            <span className="small muted">{pics.length}/{MAX_IMAGES}</span>
          </div>
          <input ref={picInput} id="photos" type="file" accept="image/*" multiple onChange={addPictures} className="sr-only" tabIndex={-1} aria-hidden="true" />
          <button type="button" className="btn ghost" onClick={() => picInput.current?.click()} disabled={pics.length >= MAX_IMAGES}>
            📷 Ajouter des photos
          </button>
          {pics.length > 0 && (
            <ul className="upload-grid" aria-label="Photos ajoutées">
              {pics.map((p) => (
                <li key={p.id} className="upload-thumb">
                  <img src={p.data} alt={p.name} />
                  <button type="button" className="upload-x" onClick={() => setPics((all) => all.filter((x) => x.id !== p.id))} aria-label={`Supprimer ${p.name}`}>
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Fichiers */}
        <div className="field">
          <div className="row between">
            <span style={{ fontWeight: 600, fontSize: 15 }}>Fichiers (PDF ou texte)</span>
            <span className="small muted">{docs.length}/{MAX_FILES}</span>
          </div>
          <input ref={docInput} id="fichiers" type="file" accept=".pdf,application/pdf,.txt,.md,.csv,text/plain" multiple onChange={addDocuments} className="sr-only" tabIndex={-1} aria-hidden="true" />
          <button type="button" className="btn ghost" onClick={() => docInput.current?.click()} disabled={docs.length >= MAX_FILES}>
            📄 Ajouter des fichiers
          </button>
          {docs.length > 0 && (
            <ul className="upload-list" aria-label="Fichiers ajoutés">
              {docs.map((d) => (
                <li key={d.id}>
                  <span className="upload-name">{d.isText ? "📝" : "📕"} {d.name}</span>
                  <span className="small muted">{kb(d.size)}</span>
                  <button type="button" className="btn ghost sm upload-remove" onClick={() => setDocs((all) => all.filter((x) => x.id !== d.id))} aria-label={`Supprimer ${d.name}`}>
                    <TrashIcon /> Supprimer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {(pics.length > 0 || docs.length > 0) && (
          <div className="row between small muted">
            <span>Total : {kb(totalBytes)} / {kb(MAX_TOTAL_BYTES)}</span>
            <button type="button" className="btn ghost sm upload-remove" onClick={() => { setPics([]); setDocs([]); setError(""); }}>
              <TrashIcon /> Tout supprimer
            </button>
          </div>
        )}

        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={loading || nothing}>{loading ? "Analyse en cours…" : "Analyser mon exercice"}</button>
      </form>
      <section className="card stack" style={{ flex: "1 1 380px" }} aria-live="polite">
        <h2 style={{ fontSize: 21 }}>Analyse de l'assistant</h2>
        {answer ? <Markdown text={answer} /> : <p className="muted">L'analyse apparaîtra ici.</p>}
      </section>
    </div>
  );
}
