"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";
import { useStream } from "./useStream";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Explique-moi un mot difficile du texte",
  "Pose-moi 3 questions pour vérifier si j'ai compris",
  "Fais-moi un petit exercice sur ce texte",
  "Aide-moi à résumer ce passage (sans le faire à ma place)",
];

export default function TutorChat({ source, page, title, level }: { source?: string; page?: string; title?: string; level: "primaire" | "co" }) {
  const greeting =
    level === "primaire"
      ? `Bonjour ! Je suis ton assistant. Pose-moi une question sur « ${title ?? "ta lecture"} ». Je ne fais pas tes devoirs, mais je t'aide à trouver tout seul.`
      : `Salut ! Je suis ton assistant de lecture pour « ${title ?? "ce texte"} ». Je t'explique, je te pose des questions et je t'indique où relire, mais je ne donne pas les réponses toutes faites.`;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const { run, loading } = useStream();
  const logRef = useRef<HTMLDivElement>(null);

  // Prévient la mascotte : elle réfléchit, parle, puis sourit quand la réponse est finie
  useEffect(() => {
    const last = messages[messages.length - 1];
    const state = loading ? (last?.role === "assistant" && last.content ? "talk" : "think") : "idle";
    window.dispatchEvent(new CustomEvent("memora:assistant", { detail: state }));
  }, [loading, messages]);
  useEffect(() => {
    if (error) window.dispatchEvent(new CustomEvent("memora:assistant", { detail: "oops" }));
  }, [error]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setError("");
    setInput("");
    const history: Msg[] = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]);
    const res = await run("/api/tuteur", { source, page, level, messages: history }, (full) => {
      setMessages([...history, { role: "assistant", content: full }]);
    });
    if (!res.ok) {
      if (!res.text) {
        setMessages(messages);
        setInput(q);
      }
      if (res.error) setError(res.error);
    }
  }

  return (
    <div className="card chat">
      <h2 style={{ fontSize: 21 }}>Mon assistant</h2>
      <div className="log" ref={logRef} aria-live="polite">
        <div className="msg assistant">{greeting}</div>
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="msg user">{m.content}</div>
          ) : (
            <div key={i} className="msg assistant">{m.content ? <Markdown text={m.content} /> : <span className="muted">Je réfléchis…</span>}</div>
          ),
        )}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {messages.length === 0 && (
        <div className="row" style={{ gap: 8 }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className="pill" style={{ fontSize: 14, textAlign: "left" }} onClick={() => send(s)} disabled={loading}>
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="row"
        style={{ flexWrap: "nowrap" }}
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <label htmlFor="question" className="sr-only">Ta question</label>
        <input id="question" type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pose ta question…" maxLength={1500} autoComplete="off" />
        <button className="btn" type="submit" disabled={loading || !input.trim()}>
          {loading ? "…" : "Envoyer"}
        </button>
      </form>
      <p className="small muted">L'assistant peut se tromper : vérifie toujours dans le texte. Ne partage pas d'informations personnelles.</p>
    </div>
  );
}
