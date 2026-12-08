"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";
import { useStream } from "./useStream";

type Msg = { role: "user" | "assistant"; content: string };

type Props = { source?: string; page?: string; title?: string; level: "primaire" | "co"; suggestions: string[] };

export default function TutorChat({ source, page, title, level, suggestions }: Props) {
  // Easter eggs : « Goutte maléfique » (ton de méchant) ou « Goutte musclée » (ton de coach). Même aide.
  const [persona, setPersona] = useState<"evil" | "buff" | "dragon" | "old" | "robot" | "noel" | "samurai" | "astral" | null>(null);
  useEffect(() => {
    try {
      setPersona(
        sessionStorage.getItem("memora_astral") === "1" ? "astral" : sessionStorage.getItem("memora_theme") === "japan" ? "samurai" : sessionStorage.getItem("memora_theme") === "noel" ? "noel" : sessionStorage.getItem("memora_theme") === "futur" ? "robot" : sessionStorage.getItem("memora_theme") === "retro" ? "old" : sessionStorage.getItem("memora_evil") === "1" ? "evil" : sessionStorage.getItem("memora_buff") === "1" ? "buff" : sessionStorage.getItem("memora_dragon") === "1" ? "dragon" : null,
      );
    } catch {}
    const on = (e: Event) => setPersona((e as CustomEvent<"evil" | "buff" | "dragon" | "old" | "robot" | "noel" | "samurai" | "astral" | null>).detail);
    window.addEventListener("memora:persona", on);
    return () => window.removeEventListener("memora:persona", on);
  }, []);
  const evil = persona === "evil";
  const greeting = persona === "astral"
    ? `Forme ultime activée : je suis la Goutte Astrale. ${title ? `Le livre « ${title} » brille comme une constellation.` : "La bibliothèque est mon ciel étoilé."} Pose ta question : je t'éclaire le chemin, mais c'est toi qui atteins l'étoile de la réponse.`
    : persona === "samurai"
    ? `Konnichiwa ! La Goutte Samouraï te salue. ${title ? `Notre chemin du jour : « ${title} ».` : "Choisis ton chemin dans la bibliothèque."} Pose ta question : je t'indique la voie, mais c'est ton esprit qui tranche la réponse.`
    : persona === "noel"
    ? `Oh oh oh ! Ici la Goutte Noël. ${title ? `On ouvre ensemble le cadeau « ${title} » ?` : "Quel livre veux-tu déballer aujourd'hui ?"} Pose-moi ta question : je t'offre des indices bien emballés, mais c'est toi qui trouves la réponse.`
    : persona === "robot"
    ? `BIP BOUP. Goutte 3000 en ligne. ${title ? `Fichier « ${title} » chargé à 100 %.` : "Bibliothèque chargée à 100 %."} Pose ta question, humain lecteur : je calcule des indices, mais la réponse finale, c'est ton cerveau qui la trouve.`
    : persona === "old"
    ? `Ah, bonjour petit ! Approche, approche… Papy Goutte connaît ${title ? `« ${title} » comme sa poche` : "tous ces livres depuis des lustres"}. Pose ta question, mais parle fort, hein ! Et comme dans le temps : je t'aide à chercher, je ne fais pas le travail à ta place.`
    : persona === "dragon"
    ? `Salut, jeune lecteur. La Goutte Dragon t'écoute. ${title ? `« ${title} » est ton terrain d'entraînement` : "Chaque livre est un terrain d'entraînement"} : pose ta question, je te montre le chemin, mais c'est toi qui fais le dernier pas.`
    : persona === "buff"
    ? `Salut champion ! Coach Goutte au rapport ! ${title ? `Aujourd'hui, on s'entraîne sur « ${title} »` : "Aujourd'hui, on entraîne ton cerveau"}. Pose ta question : je ne fais pas l'exercice à ta place, mais je te pousse jusqu'à la ligne d'arrivée !`
    : evil
    ? `Mwahaha… Te voilà, petit lecteur. Je suis la Goutte maléfique, et je connais tous les secrets ${title ? `de « ${title} »` : "de ta bibliothèque"}. Pose ta question… si tu l'oses. (Mais je ne ferai PAS tes devoirs à ta place, mon plan est bien trop diabolique pour ça.)`
    : title
    ? level === "primaire"
      ? `Bonjour ! Je suis ton assistant. Pose-moi une question sur « ${title} ». Je ne fais pas tes devoirs, mais je t'aide à trouver tout seul.`
      : `Salut ! Je suis ton assistant de lecture pour « ${title} ». Je t'explique, je te pose des questions et je t'indique où relire, mais je ne donne pas les réponses toutes faites.`
    : level === "primaire"
      ? "Bonjour ! Je connais tous les livres de ta bibliothèque. Je peux t'en conseiller un, t'aider à réviser ou te résumer une page."
      : "Salut ! Je connais toute ta bibliothèque : je peux te conseiller une lecture, t'aider à choisir quoi réviser ou te résumer une page.";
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
    const res = await run("/api/tuteur", { source, page, level, messages: history, persona: persona === "astral" ? "astrale" : persona === "samurai" ? "samourai" : persona === "noel" ? "noel" : persona === "robot" ? "robot" : persona === "old" ? "ancien" : evil ? "mechante" : persona === "buff" ? "coach" : persona === "dragon" ? "maitre" : undefined }, (full) => {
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
          {suggestions.map((s) => (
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
