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
  const [hasEnd, setHasEnd] = useState(false);
  const [end, setEnd] = useState("");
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
    if (when === "later" && !date) return setError("Choisis la date et l'heure de début.");
    if (hasEnd && !end) return setError("Choisis la date de fin, ou retire-la.");
    const start = when === "later" ? new Date(date) : new Date();
    if (hasEnd && new Date(end) <= start) return setError("La date de fin doit être après la date de début.");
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
          dueAt: hasEnd ? new Date(end).toISOString() : "",
        }),
      });
      if (!res.ok) throw new Error((await res.text()) || "Le partage a échoué.");
      const { share } = await res.json();
      const fin = share.dueAt ? ` À rendre ${fmt(share.dueAt)}.` : "";
      setDone((when === "later" ? `Programmé pour ${share.targetLabel}, visible ${fmt(share.publishAt)}.` : `Partagé avec ${share.targetLabel}.`) + fin);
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
        <span style={{ fontWeight: 700, fontSize: 15 }}>Début</span>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="pill" aria-pressed={when === "now"} onClick={() => setWhen("now")}>Maintenant</button>
          <button type="button" className="pill" aria-pressed={when === "later"} onClick={() => setWhen("later")}>Choisir une date</button>
        </div>
        {when === "later" && (
          <input type="datetime-local" aria-label="Date et heure de début" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
        )}
      </div>
      <div className="field">
        <span style={{ fontWeight: 700, fontSize: 15 }}>Fin <span className="muted" style={{ fontWeight: 400 }}>(facultatif)</span></span>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="pill" aria-pressed={!hasEnd} onClick={() => setHasEnd(false)}>Pas de date de fin</button>
          <button type="button" className="pill" aria-pressed={hasEnd} onClick={() => setHasEnd(true)}>À rendre pour le…</button>
        </div>
        {hasEnd && (
          <input type="datetime-local" aria-label="Date et heure de fin" min={when === "later" && date ? date : minDate} value={end} onChange={(e) => setEnd(e.target.value)} />
        )}
        {hasEnd && <p className="small muted">La date de fin s'affiche dans « Mes devoirs » et dans le calendrier des élèves et des parents.</p>}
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
