"use client";

import { useState } from "react";
import type { Quiz } from "@/lib/quiz";

export type ShareClass = { id: string; label: string; students: { id: string; name: string }[] };
type Book = { source: string; page: string; title: string; subject: string };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("fr-CH", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Choisir à qui partager (classe ou élève), quand (maintenant ou plus tard), avec un petit message. */
export default function SharePanel({
  kind,
  title,
  content,
  book,
  quiz,
  classes,
  onShared,
}: {
  kind: "activite" | "livre" | "quiz";
  title: string;
  content?: string;
  quiz?: Quiz;
  book?: Book;
  classes: ShareClass[];
  onShared?: () => void;
}) {
  const [who, setWho] = useState(classes[0] ? `classe:${classes[0].id}` : "");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  const minDate = new Date(Date.now() + 5 * 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  async function share() {
    setError("");
    setDone("");
    if (!who) return setError("Choisis une classe ou un élève.");
    if (when === "later" && !date) return setError("Choisis la date et l'heure.");
    const [type, id] = who.split(":");
    setBusy(true);
    try {
      const res = await fetch("/api/partages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          content,
          book,
          quiz,
          anonymous: kind === "quiz" ? anonymous : undefined,
          note,
          target: type === "classe" ? { type, classId: id } : { type, userId: id },
          publishAt: when === "later" ? new Date(date).toISOString() : "",
        }),
      });
      if (!res.ok) throw new Error((await res.text()) || "Le partage a échoué.");
      const { share } = await res.json();
      setDone(when === "later" ? `Programmé pour ${share.targetLabel}, visible ${fmt(share.publishAt)}.` : `Partagé avec ${share.targetLabel}.`);
      setNote("");
      onShared?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Le partage a échoué.");
    } finally {
      setBusy(false);
    }
  }

  if (!classes.length) return <p className="small muted">Aucune classe à laquelle partager.</p>;

  return (
    <div className="share-panel stack" style={{ gap: 12 }}>
      <div className="field">
        <label htmlFor={`qui-${kind}`}>Partager avec</label>
        <select id={`qui-${kind}`} value={who} onChange={(e) => setWho(e.target.value)}>
          {classes.map((c) => (
            <optgroup key={c.id} label={c.label}>
              <option value={`classe:${c.id}`}>Toute la classe ({c.students.length} élèves)</option>
              {c.students.map((s) => (
                <option key={s.id} value={`eleve:${s.id}`}>{s.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="field">
        <span style={{ fontWeight: 600, fontSize: 15 }}>Quand</span>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="pill" aria-pressed={when === "now"} onClick={() => setWhen("now")}>Maintenant</button>
          <button type="button" className="pill" aria-pressed={when === "later"} onClick={() => setWhen("later")}>Programmer</button>
        </div>
        {when === "later" && (
          <input type="datetime-local" aria-label="Date et heure de publication" min={minDate} value={date} onChange={(e) => setDate(e.target.value)}
            style={{ font: "inherit", padding: "10px 12px", border: "1.5px solid #cbd5e1", borderRadius: 10 }} />
        )}
      </div>
      {kind === "quiz" && (
        <div className="field">
          <span style={{ fontWeight: 600, fontSize: 15 }}>Résultats</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={!anonymous} onClick={() => setAnonymous(false)}>Avec les noms</button>
            <button type="button" className="pill" aria-pressed={anonymous} onClick={() => setAnonymous(true)}>Anonymes</button>
          </div>
          <p className="small muted">
            {anonymous
              ? "Vous verrez la moyenne et les questions difficiles pour la classe, mais pas qui a répondu quoi. Idéal pour un sondage de compréhension sans pression."
              : "Vous verrez la note de chaque élève, pour suivre ses progrès et l'aider."}
          </p>
        </div>
      )}
      <div className="field">
        <label htmlFor={`note-${kind}`}>Message pour les élèves (facultatif)</label>
        <input id={`note-${kind}`} type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="ex. À lire pour jeudi" />
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {done && (
        <div className="ok" role="status">
          ✓ {done} <a href="/enseignant/partages" style={{ fontWeight: 600 }}>Voir mes partages →</a>
        </div>
      )}
      <button type="button" className="btn" onClick={share} disabled={busy}>
        {busy ? "Envoi…" : when === "later" ? "Programmer le partage" : "Partager maintenant"}
      </button>
    </div>
  );
}
