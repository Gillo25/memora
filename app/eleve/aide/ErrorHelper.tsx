"use client";

import { useRef, useState } from "react";
import Markdown from "@/components/Markdown";
import { useStream } from "@/components/useStream";

const SUBJECTS = ["", "Français", "Mathématiques", "Sciences", "Histoire", "Géographie", "Allemand", "Anglais"];

async function shrink(file: File): Promise<string> {
  // Réduit la photo (max 1600 px) pour rester sous la limite d'envoi.
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ErrorHelper() {
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const { run, loading } = useStream();
  const fileRef = useRef<HTMLInputElement>(null);

  function removeImage() {
    setImage(null);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return setImage(null);
    if (!f.type.startsWith("image/")) {
      setError("Ajoute une image (photo ou capture d'écran).");
      return;
    }
    setError("");
    try {
      setImage(await shrink(f));
    } catch {
      setError("Impossible de lire cette image.");
    }
  }

  async function analyse(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAnswer("");
    const res = await run("/api/erreurs", { text, subject, image }, setAnswer);
    if (!res.ok && res.error) setError(res.error);
  }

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
          <textarea id="exercice" rows={9} value={text} onChange={(e) => setText(e.target.value)} maxLength={6000}
            placeholder={"Exemple :\n1. Calcule 3/4 de 20. Ma réponse : 12\n2. Quelle est la cause de l'exode rural ? Ma réponse : les usines ferment."} />
        </div>
        <div className="field">
          <label htmlFor="photo">Ou une photo de l'exercice</label>
          <input ref={fileRef} id="photo" type="file" accept="image/*" capture="environment" onChange={onFile} />
          {image && (
            <div className="upload-preview">
              <img src={image} alt="Aperçu de la photo importée" />
              <button type="button" className="btn ghost sm upload-remove" onClick={removeImage}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                </svg>
                Supprimer l'image
              </button>
            </div>
          )}
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={loading || (!text.trim() && !image)}>{loading ? "Analyse en cours…" : "Analyser mon exercice"}</button>
      </form>
      <section className="card stack" style={{ flex: "1 1 380px" }} aria-live="polite">
        <h2 style={{ fontSize: 21 }}>Analyse de l'assistant</h2>
        {answer ? <Markdown text={answer} /> : <p className="muted">L'analyse apparaîtra ici.</p>}
      </section>
    </div>
  );
}
