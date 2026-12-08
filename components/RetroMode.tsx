"use client";

import { useEffect, useState } from "react";

const WORD = "retro";

/**
 * Easter egg « retro » : taper « retro » (hors d'un champ de texte) fait passer tout le site
 * en noir et blanc, façon vieille télévision. Le même mot remet les couleurs.
 * Le filtre est un calque posé au-dessus de la page (il ne bloque pas les clics).
 */
export default function RetroMode() {
  const [on, setOn] = useState(false);
  const [boot, setBoot] = useState(false);

  useEffect(() => {
    try {
      setOn(sessionStorage.getItem("memora_retro") === "1");
    } catch {}
    const set = (v: boolean, anim = true) => {
      setOn(v);
      try {
        sessionStorage.setItem("memora_retro", v ? "1" : "0");
      } catch {}
      if (v && anim) {
        setBoot(true);
        setTimeout(() => setBoot(false), 1100);
      }
      window.dispatchEvent(new CustomEvent("memora:retro", { detail: v }));
    };
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : " ")).slice(-WORD.length);
      if (typed === WORD) {
        typed = "";
        setOn((cur) => {
          setTimeout(() => set(!cur), 0);
          return cur;
        });
      }
    };
    // Une autre transformation de la goutte éteint le mode rétro
    const off = () => set(false, false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("memora:retro-off", off);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("memora:retro-off", off);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("retro", on);
  }, [on]);

  if (!on) return null;
  return (
    <div className={boot ? "retro-tv boot" : "retro-tv"} aria-hidden="true">
      <span className="retro-noise" />
    </div>
  );
}
