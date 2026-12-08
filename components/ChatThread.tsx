"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChatMsg } from "@/lib/messages";

type Props = {
  conv: string;
  me: string;
  title: string;
  subtitle: string;
  initial: { messages: ChatMsg[]; total: number; otherSeen: number };
  backHref?: string;
};

const EVERY = 3000; // vérifie les nouveaux messages toutes les 3 secondes (onglet visible seulement)

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("fr-CH", today ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Conversation en temps réel entre un parent et un·e enseignant·e. */
export default function ChatThread({ conv, me, title, subtitle, initial, backHref }: Props) {
  const [messages, setMessages] = useState<ChatMsg[]>(initial.messages);
  const [otherSeen, setOtherSeen] = useState(initial.otherSeen);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const total = useRef(initial.total);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop = false;
    async function poll() {
      if (document.hidden || stop) return;
      try {
        const res = await fetch(`/api/messages?conv=${encodeURIComponent(conv)}&after=${total.current}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { messages: ChatMsg[]; total: number; otherSeen: number };
        if (stop) return;
        if (data.total > total.current) {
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

  // Index du dernier message envoyé par moi, et s'il a été lu
  const lastMine = messages.map((m) => m.from).lastIndexOf(me);
  const lastMineRead = lastMine >= 0 && otherSeen > lastMine;

  return (
    <section className="card chat-thread">
      <header className="chat-head">
        {backHref && <Link href={backHref} className="chat-back" aria-label="Retour aux conversations">←</Link>}
        <div className="stack" style={{ gap: 0 }}>
          <strong>{title}</strong>
          <span className="small muted">{subtitle}</span>
        </div>
        <span className="chat-live" title="Les nouveaux messages arrivent automatiquement">● en direct</span>
      </header>
      <div className="chat-log" ref={logRef} aria-live="polite">
        {!messages.length && <p className="muted small chat-hint">Aucun message pour l'instant. Écrivez le premier : il arrivera en direct chez votre interlocuteur.</p>}
        {messages.map((m, i) => (
          <div key={m.id} className={m.from === me ? "bubble mine" : "bubble"}>
            <p>{m.text}</p>
            <span className="bubble-meta">
              {when(m.at)}
              {i === lastMine && <> · {lastMineRead ? "Vu" : "Envoyé"}</>}
            </span>
          </div>
        ))}
      </div>
      {error && <p className="warn" role="alert">{error}</p>}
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
      <p className="small muted">Messagerie de l'école : restez courtois. Les numéros de téléphone et adresses e-mail sont bloqués.</p>
    </section>
  );
}
