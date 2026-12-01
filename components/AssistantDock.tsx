"use client";

import { useEffect, useRef, useState } from "react";

const TIPS = [
  "Besoin d'aide ? Clique sur moi !",
  "Un mot difficile ? Demande-moi !",
  "Tu veux un indice ?",
  "Je peux t'expliquer une phrase !",
];

/**
 * Le texte prend toute la place. La mascotte en bas à droite ouvre l'assistant :
 * panneau à droite sur ordinateur, panneau en bas sur téléphone.
 * Elle flotte, se penche vers la souris, fait coucou et propose de l'aide de temps en temps.
 */
export default function AssistantDock({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const [jump, setJump] = useState(false);
  const [tilt, setTilt] = useState(0);
  const used = useRef(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Bulle d'aide : apparaît après quelques secondes, puis de temps en temps, tant que l'élève n'a pas ouvert l'assistant
  useEffect(() => {
    try {
      used.current = sessionStorage.getItem("memora_mascotte") === "1";
    } catch {}
    if (used.current) return;
    let i = 0;
    const show = () => {
      if (used.current) return;
      setTip(TIPS[i++ % TIPS.length]);
      setTimeout(() => setTip(null), 6000);
    };
    const first = setTimeout(show, 4000);
    const loop = setInterval(show, 45000);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  }, []);

  // La mascotte se penche doucement vers la souris (ordinateur)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = btn.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        setTilt(Math.max(-12, Math.min(12, dx / 40)));
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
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
    }, 380);
  }

  return (
    <>
      <div className="mascot-dock" hidden={open}>
        {tip && (
          <button type="button" className="mascot-tip" onClick={openAssistant}>
            {tip}
          </button>
        )}
        <button
          ref={btn}
          type="button"
          className={jump ? "fab mascot jump" : "fab mascot"}
          onClick={openAssistant}
          aria-controls="assistant"
          aria-expanded={open}
          aria-label="Ouvrir mon assistant"
          title="Mon assistant"
        >
          <span className="mascot-body" style={{ transform: `rotate(${tilt}deg)` }}>
            <img src="/mascotte.webp" alt="" width={96} height={96} draggable={false} />
          </span>
          <span className="mascot-shadow" aria-hidden="true" />
        </button>
      </div>
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="assistant" className={open ? "assistant open" : "assistant"} aria-label="Assistant de lecture">
        <span className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <span className="row" style={{ gap: 10 }}>
            <img src="/mascotte.webp" alt="" width={40} height={40} className="mascot-mini" />
            <strong>Mon assistant</strong>
          </span>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        {children}
      </aside>
    </>
  );
}
