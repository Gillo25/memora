"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";

const SUBJECTS = ["Français", "Mathématiques", "Sciences", "Histoire", "Géographie", "Arts et musique", "Allemand", "Anglais", "Autre"];
const MAX_MB = 100;

type ClassOption = { id: string; label: string; students: number };

/** Formulaire d'envoi d'un livre scanné (PDF) pour une classe. */
export default function PdfUploader({ classes, enabled }: { classes: ClassOption[]; enabled: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Français");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function pick(f: File | undefined) {
    setError("");
    setDone("");
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("Choisissez un fichier PDF.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`Ce fichier fait ${(f.size / 1048576).toFixed(0)} Mo : le maximum est ${MAX_MB} Mo.`);
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim());
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim() || !classId) return;
    setError("");
    setDone("");
    setProgress(0);
    try {
      const safe = file.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9.]+/g, "-").replace(/-+/g, "-").slice(-80) || "livre.pdf";
      const blob = await upload(`livres-pdf/fichiers/${classId}/${safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`}`, file, {
        access: "private",
        handleUploadUrl: "/api/livres-pdf/upload",
        contentType: "application/pdf",
        multipart: file.size > 8 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });
      const res = await fetch("/api/livres-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, subject, classId, note, pathname: blob.pathname }),
      });
      if (!res.ok) throw new Error(await res.text());
      const label = classes.find((c) => c.id === classId)?.label ?? "";
      setDone(`« ${title} » est disponible pour la classe ${label}.`);
      setFile(null);
      setTitle("");
      setNote("");
      if (input.current) input.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'envoi a échoué. Réessayez.");
    } finally {
      setProgress(null);
    }
  }

  if (!classes.length) return <p className="muted">Aucune classe ne vous est attribuée. Demandez à l'administration de vous rattacher à une classe.</p>;
  if (!enabled) return <p className="warn">Le stockage des fichiers n'est pas activé sur ce serveur : l'envoi de PDF est indisponible.</p>;

  const busy = progress !== null;
  return (
    <form className="stack" onSubmit={send}>
      <label
        className={file ? "pdf-drop has-file" : "pdf-drop"}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
      >
        <input ref={input} type="file" accept="application/pdf,.pdf" onChange={(e) => pick(e.target.files?.[0])} disabled={busy} />
        {file ? (
          <span>
            <strong>{file.name}</strong>
            <br />
            <span className="small muted">{(file.size / 1048576).toFixed(1)} Mo · cliquer pour changer</span>
          </span>
        ) : (
          <span>
            <strong>Choisir un PDF</strong> ou le glisser ici
            <br />
            <span className="small muted">Livre ou fiches scannés · {MAX_MB} Mo maximum</span>
          </span>
        )}
      </label>

      <div className="grid">
        <label className="field">
          <span>Titre du livre</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} disabled={busy} placeholder="Ex. Le Petit Prince, chapitres 1 à 3" />
        </label>
        <label className="field">
          <span>Matière</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} disabled={busy}>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Classe</span>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={busy}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.students} élèves)</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Consigne pour les élèves (facultatif)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} disabled={busy} placeholder="Ex. Lire les pages 4 à 12 pour lundi" />
      </label>

      {busy && (
        <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress}%` }} />
          <em>Envoi… {progress} %</em>
        </div>
      )}
      {error && <p className="warn" role="alert">{error}</p>}
      {done && <p className="ok" role="status">{done}</p>}
      <button className="btn" type="submit" disabled={!file || !title.trim() || busy} style={{ alignSelf: "flex-start" }}>
        {busy ? "Envoi en cours…" : "Mettre à disposition de la classe"}
      </button>
    </form>
  );
}
