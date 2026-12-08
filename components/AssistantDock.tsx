"use client";

import { useEffect, useRef, useState } from "react";
import Mascot, { type MascotMood } from "./Mascot";

const TIPS = [
  "Besoin d'aide ? Clique sur moi !",
  "Un mot difficile ? Demande-moi !",
  "Tu veux un indice ?",
  "Je peux t'expliquer une phrase !",
];
const SLEEP_AFTER = 25000; // s'endort sans activité
const SECRET = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"];

/**
 * Le texte prend toute la place. La mascotte en bas à droite ouvre l'assistant :
 * panneau à droite sur ordinateur, panneau en bas sur téléphone.
 * Elle suit la souris des yeux, cligne, sourit au survol, parle dans sa bulle,
 * s'endort si personne ne bouge, et réfléchit pendant que l'assistant prépare sa réponse.
 */
export default function AssistantDock({ children, tips = TIPS }: { children: React.ReactNode; tips?: string[] }) {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const [talking, setTalking] = useState(false);
  const [hover, setHover] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [waking, setWaking] = useState(false);
  const [jump, setJump] = useState(false);
  const [ai, setAi] = useState<MascotMood>("idle");
  const used = useRef(false);
  const [hero, setHero] = useState(false);
  const [flying, setFlying] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Bulle d'aide : après quelques secondes, puis de temps en temps, tant que l'élève n'a pas ouvert l'assistant
  useEffect(() => {
    try {
      used.current = sessionStorage.getItem("memora_mascotte") === "1";
    } catch {}
    if (used.current) return;
    let i = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const show = () => {
      if (used.current) return;
      setTip(tips[i++ % tips.length]);
      setTalking(true);
      timers.push(setTimeout(() => setTalking(false), 1800));
      timers.push(setTimeout(() => setTip(null), 6500));
    };
    timers.push(setTimeout(show, 4000));
    const loop = setInterval(show, 45000);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(loop);
    };
  }, []);

  // S'endort sans activité, se réveille (surprise) dès qu'on bouge
  useEffect(() => {
    let last = Date.now();
    let sleeping = false;
    const wake = () => {
      last = Date.now();
      if (sleeping) {
        sleeping = false;
        setAsleep(false);
        setWaking(true);
        setTimeout(() => setWaking(false), 900);
      }
    };
    const check = setInterval(() => {
      if (!sleeping && Date.now() - last > SLEEP_AFTER) {
        sleeping = true;
        setAsleep(true);
      }
    }, 1000);
    const evts = ["pointermove", "pointerdown", "keydown", "scroll", "touchstart"] as const;
    evts.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      clearInterval(check);
      evts.forEach((e) => window.removeEventListener(e, wake));
    };
  }, []);

  // État de l'assistant (envoyé par le chat) : réfléchit, parle, content quand il a fini, gêné en cas d'erreur
  useEffect(() => {
    let prev: string = "idle";
    let t: ReturnType<typeof setTimeout>;
    const onAi = (e: Event) => {
      const s = (e as CustomEvent<string>).detail;
      clearTimeout(t);
      if (s === "idle" && (prev === "talk" || prev === "think")) {
        setAi("happy");
        t = setTimeout(() => setAi("idle"), 1600);
      } else if (s === "oops") {
        setAi("oops");
        t = setTimeout(() => setAi("idle"), 2500);
      } else setAi(s as MascotMood);
      prev = s;
    };
    window.addEventListener("memora:assistant", onAi);
    return () => window.removeEventListener("memora:assistant", onAi);
  }, []);

  // Easter egg : ↑ ↑ ↓ ↓ ← → ← → transforme la mascotte en « Super Goutte » (et la remet normale)
  useEffect(() => {
    try {
      setHero(sessionStorage.getItem("memora_hero") === "1");
    } catch {}
    let pos = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      pos = e.key === SECRET[pos] ? pos + 1 : e.key === SECRET[0] ? 1 : 0;
      if (pos < SECRET.length) return;
      pos = 0;
      setHero((h) => {
        const next = !h;
        try {
          sessionStorage.setItem("memora_hero", next ? "1" : "0");
        } catch {}
        if (next) {
          setFlying(true);
          setTip("Super Goutte à la rescousse !");
          setTalking(true);
          setTimeout(() => setFlying(false), 1600);
          setTimeout(() => setTalking(false), 1800);
          setTimeout(() => setTip(null), 4000);
        }
        return next;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openAssistant() {
    used.current = true;
    try {
      sessionStorage.setItem("memora_mascotte", "1");
    } catch {}
    setTip(null);
    setJump(true);
    setTimeout(() => {
      setJump(false);
      setOpen(true);
    }, 420);
  }

  const mood: MascotMood = jump || hover ? "happy" : waking ? "surprise" : asleep ? "sleep" : talking ? "talk" : "idle";

  return (
    <>
      <div className={flying ? "mascot-dock flying" : "mascot-dock"} hidden={open}>
        {flying && (
          <span className="hero-sparkles" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ ["--i" as string]: i } as React.CSSProperties} />)}
          </span>
        )}
        {tip && (
          <button type="button" className="mascot-tip" onClick={openAssistant}>
            {tip}
          </button>
        )}
        <button
          type="button"
          className={`fab mascot${jump ? " jump" : ""}${hover ? " hover" : ""}`}
          onClick={openAssistant}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
          aria-controls="assistant"
          aria-expanded={open}
          aria-label="Ouvrir mon assistant"
          title="Mon assistant"
        >
          <span className="mascot-body">
            <Mascot mood={flying ? "happy" : mood} size={68} hero={hero} />
          </span>
          <span className="mascot-shadow" aria-hidden="true" />
        </button>
      </div>
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="assistant" className={open ? "assistant open" : "assistant"} aria-label="Assistant de lecture">
        <span className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <span className="row" style={{ gap: 10 }}>
            <span className="mascot-mini">{open && <Mascot mood={ai} size={44} hero={hero} />}</span>
            <strong>Mon assistant</strong>
          </span>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        {children}
      </aside>
    </>
  );
}
