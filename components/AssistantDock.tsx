"use client";

import { useEffect, useState } from "react";

/**
 * Le texte prend toute la place. Le bouton « Mon assistant » en bas à droite ouvre l'assistant :
 * panneau à droite sur ordinateur, panneau en bas sur téléphone.
 */
export default function AssistantDock({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="fab btn" onClick={() => setOpen(true)} aria-controls="assistant" aria-expanded={open} hidden={open}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16v11H8l-4 4z" />
        </svg>
        Mon assistant
      </button>
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="assistant" className={open ? "assistant open" : "assistant"} aria-label="Assistant de lecture">
        <span className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <strong>Mon assistant</strong>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        {children}
      </aside>
    </>
  );
}
