"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Formulaire enseignant : ajouter une échéance, un événement ou un rappel au calendrier. */
export default function AgendaForm({ defaultDate, classes }: { defaultDate: string; classes: { id: string; label: string }[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("");
  const [category, setCategory] = useState("echeance");
  const [visibility, setVisibility] = useState<"perso" | "classe">("perso");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Le jour cliqué dans le calendrier devient la date proposée
  useEffect(() => setDate(defaultDate), [defaultDate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/agenda", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, date, time, category, visibility, classId, details }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: (await res?.text()) || "Impossible d'ajouter pour l'instant." });
    setTitle("");
    setTime("");
    setDetails("");
    setMsg({ ok: true, text: visibility === "classe" ? "Ajouté : visible par tout le monde." : "Ajouté : visible seulement par vous." });
    router.refresh();
  }

  return (
    <form className="stack agenda-form" style={{ gap: 10 }} onSubmit={submit}>
      <label className="small" htmlFor="ag-title">Titre</label>
      <input id="ag-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="ex. Évaluation de géographie" required />
      <div className="agenda-row">
        <div className="stack" style={{ gap: 4 }}>
          <label className="small" htmlFor="ag-date">Date</label>
          <input id="ag-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="stack" style={{ gap: 4 }}>
          <label className="small" htmlFor="ag-time">Heure <span className="muted">(option)</span></label>
          <input id="ag-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      <span className="small">Type</span>
      <div className="row" style={{ gap: 6 }}>
        {[
          ["echeance", "Échéance"],
          ["evenement", "Événement"],
          ["rappel", "Rappel"],
        ].map(([id, label]) => (
          <button key={id} type="button" className="pill" aria-pressed={category === id} onClick={() => setCategory(id)}>
            {label}
          </button>
        ))}
      </div>
      <span className="small">Visible par</span>
      <div className="agenda-vis" role="radiogroup" aria-label="Visibilité">
        <button type="button" role="radio" aria-checked={visibility === "perso"} className={visibility === "perso" ? "on" : ""} onClick={() => setVisibility("perso")}>
          <b>🔒 Moi</b>
          <small>Seulement vous</small>
        </button>
        <button type="button" role="radio" aria-checked={visibility === "classe"} className={visibility === "classe" ? "on" : ""} onClick={() => setVisibility("classe")} disabled={!classes.length}>
          <b>👥 Tout le monde</b>
          <small>Élèves et parents de la classe</small>
        </button>
      </div>
      {visibility === "classe" && classes.length > 1 && (
        <select aria-label="Classe" value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Classe {c.label}
            </option>
          ))}
        </select>
      )}
      <label className="small" htmlFor="ag-details">Note (facultatif)</label>
      <textarea id="ag-details" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={400} placeholder={visibility === "classe" ? "ex. Réviser les pages 12 à 18" : "ex. Préparer les copies"} />
      <button className="btn" type="submit" disabled={busy || !title.trim()}>
        {busy ? "Ajout…" : "Ajouter au calendrier"}
      </button>
      {msg && <p className={`small ${msg.ok ? "agenda-ok" : "agenda-err"}`}>{msg.text}</p>}
    </form>
  );
}

/** Bouton pour supprimer une entrée d'agenda. */
export function DeleteNote({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="agenda-del"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Supprimer cette entrée du calendrier ?")) return;
        setBusy(true);
        await fetch(`/api/agenda?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
        router.refresh();
      }}
    >
      {busy ? "Suppression…" : "Supprimer"}
    </button>
  );
}
