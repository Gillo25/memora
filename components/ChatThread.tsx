"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChatMsg } from "@/lib/messages";

type Props = {
  conv: string;
  me: string;
  title: string;
  subtitle: string;
  initial: { messages: ChatMsg[]; total: number; otherSeen: number; rev: number };
  backHref?: string;
  admin?: boolean; // administration : lecture seule, peut supprimer n'importe quel message ou toute la conversation
};

const EVERY = 3000; // vérifie les nouveaux messages toutes les 3 secondes (onglet visible seulement)

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("fr-CH", today ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Conversation en temps réel entre un parent et un·e enseignant·e. */
export default function ChatThread({ conv, me, title, subtitle, initial, backHref, admin }: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMsg[]>(initial.messages);
  const [otherSeen, setOtherSeen] = useState(initial.otherSeen);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const total = useRef(initial.total);
  const rev = useRef(initial.rev);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop = false;
    async function poll() {
      if (document.hidden || stop) return;
      try {
        let res = await fetch(`/api/messages?conv=${encodeURIComponent(conv)}&after=${total.current}`, { cache: "no-store" });
        if (!res.ok) return;
        let data = (await res.json()) as { messages: ChatMsg[]; total: number; otherSeen: number; rev: number };
        // Un message a été modifié ou supprimé (ou la conversation vidée) : on recharge tout
        if (data.rev !== rev.current || data.total < total.current) {
          res = await fetch(`/api/messages?conv=${encodeURIComponent(conv)}&after=0`, { cache: "no-store" });
          if (!res.ok) return;
          data = await res.json();
          if (stop) return;
          rev.current = data.rev;
          total.current = data.total;
          setMessages(data.messages);
        } else if (data.total > total.current) {
          if (stop) return;
          total.current = data.total;
          setMessages((m) => {
            const ids = new Set(m.map((x) => x.id));
            return [...m, ...data.messages.filter((x) => !ids.has(x.id))];
          });
        }
        setOtherSeen(data.otherSeen);
      } catch {}
    }
    const id = setInterval(poll, EVERY);
    const onVisible = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [conv]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const replace = (m: ChatMsg) => setMessages((all) => all.map((x) => (x.id === m.id ? m : x)));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conv, text: t }) });
      if (!res.ok) throw new Error((await res.text()) || "Le message n'a pas pu être envoyé.");
      const { message, total: n } = (await res.json()) as { message: ChatMsg; total: number };
      setText("");
      setMessages((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
      // Si un message de l'autre est arrivé entre-temps, il sera récupéré au prochain passage
      if (n === total.current + 1) total.current = n;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le message n'a pas pu être envoyé.");
    } finally {
      setSending(false);
    }
  }

  async function saveEdit() {
    if (!editing) return;
    const t = editing.text.trim();
    if (!t) return;
    setBusyId(editing.id);
    setError("");
    try {
      const res = await fetch("/api/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conv, id: editing.id, text: t }) });
      if (!res.ok) throw new Error((await res.text()) || "La modification a échoué.");
      replace((await res.json()).message);
      rev.current += 1;
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "La modification a échoué.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(m: ChatMsg) {
    const question = admin
      ? `Supprimer ce message de ${m.fromName} ? Une mention « supprimé par l'administration » restera à sa place.`
      : "Supprimer ce message ? Votre interlocuteur verra « Message supprimé ».";
    if (!confirm(question)) return;
    setBusyId(m.id);
    setError("");
    try {
      const res = await fetch(`/api/messages?conv=${encodeURIComponent(conv)}&id=${encodeURIComponent(m.id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.text()) || "La suppression a échoué.");
      replace((await res.json()).message);
      rev.current += 1;
    } catch (err) {
      setError(err instanceof Error ? err.message : "La suppression a échoué.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeConversation() {
    if (!confirm(`Supprimer toute la conversation (${messages.length} message${messages.length > 1 ? "s" : ""}) ? Cette action est définitive.`)) return;
    setError("");
    const res = await fetch(`/api/messages?conv=${encodeURIComponent(conv)}`, { method: "DELETE" });
    if (!res.ok) return setError((await res.text()) || "La suppression a échoué.");
    router.push("/admin/messages");
    router.refresh();
  }

  // Index du dernier message envoyé par moi, et s'il a été lu
  const lastMine = admin ? -1 : messages.map((m) => m.from).lastIndexOf(me);
  const lastMineRead = lastMine >= 0 && otherSeen > lastMine;

  return (
    <section className="card chat-thread">
      <header className="chat-head">
        {backHref && <Link href={backHref} className="chat-back" aria-label="Retour aux conversations">←</Link>}
        <div className="stack" style={{ gap: 0 }}>
          <strong>{title}</strong>
          <span className="small muted">{subtitle}</span>
        </div>
        {admin ? (
          <button type="button" className="btn danger sm" style={{ marginLeft: "auto" }} onClick={removeConversation} disabled={!messages.length}>
            Supprimer la conversation
          </button>
        ) : (
          <span className="chat-live" title="Les nouveaux messages arrivent automatiquement">● en direct</span>
        )}
      </header>
      <div className="chat-log" ref={logRef} aria-live="polite">
        {!messages.length && (
          <p className="muted small chat-hint">
            {admin ? "Cette conversation est vide." : "Aucun message pour l'instant. Écrivez le premier : il arrivera en direct chez votre interlocuteur."}
          </p>
        )}
        {messages.map((m, i) => {
          const mine = !admin && m.from === me;
          const canEdit = mine && !m.deleted;
          const canDelete = !m.deleted && (mine || admin);
          if (editing?.id === m.id) {
            return (
              <div key={m.id} className="bubble mine editing">
                <textarea
                  value={editing.text}
                  onChange={(e) => setEditing({ id: m.id, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      saveEdit();
                    }
                    if (e.key === "Escape") setEditing(null);
                  }}
                  rows={2}
                  maxLength={2000}
                  autoFocus
                  aria-label="Modifier le message"
                />
                <span className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                  <button type="button" className="btn ghost sm" onClick={() => setEditing(null)}>Annuler</button>
                  <button type="button" className="btn sm" onClick={saveEdit} disabled={busyId === m.id || !editing.text.trim()}>Enregistrer</button>
                </span>
              </div>
            );
          }
          return (
            <div key={m.id} className={`bubble${mine ? " mine" : ""}${m.deleted ? " deleted" : ""}`}>
              {admin && <span className="bubble-author">{m.fromName}</span>}
              {m.deleted ? (
                <p>{m.deleted === "admin" ? "🚫 Message supprimé par l'administration" : "🚫 Message supprimé"}</p>
              ) : (
                <p>{m.text}</p>
              )}
              <span className="bubble-meta">
                {when(m.at)}
                {m.editedAt && !m.deleted && " · modifié"}
                {i === lastMine && <> · {lastMineRead ? "Vu" : "Envoyé"}</>}
              </span>
              {(canEdit || canDelete) && (
                <span className="bubble-actions">
                  {canEdit && (
                    <button type="button" onClick={() => setEditing({ id: m.id, text: m.text })} disabled={busyId === m.id} aria-label="Modifier ce message">
                      ✏️ Modifier
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => remove(m)} disabled={busyId === m.id} aria-label="Supprimer ce message">
                      🗑️ Supprimer
                    </button>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="warn" role="alert">{error}</p>}
      {!admin && (
        <>
          <form className="chat-form" onSubmit={send}>
            <label htmlFor="chat-text" className="sr-only">Votre message</label>
            <textarea
              id="chat-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  (e.currentTarget.form as HTMLFormElement).requestSubmit();
                }
              }}
              placeholder="Écrire un message…"
              rows={2}
              maxLength={2000}
            />
            <button className="btn" type="submit" disabled={sending || !text.trim()}>{sending ? "…" : "Envoyer"}</button>
          </form>
          <p className="small muted">Messagerie de l'école : restez courtois. Vous pouvez modifier ou supprimer vos messages. Les numéros de téléphone et adresses e-mail sont bloqués.</p>
        </>
      )}
      {admin && <p className="small muted">Mode administration : lecture seule. Les messages supprimés laissent une mention visible par le parent et l'enseignant·e.</p>}
    </section>
  );
}
