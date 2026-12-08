"use client";

import { useEffect, useState } from "react";

type Mode = "retro" | "futur" | "noel" | null;
const WORDS: Exclude<Mode, null>[] = ["retro", "futur", "noel"];

/**
 * Easter eggs de thème, sur tout le site (taper le mot hors d'un champ de texte) :
 * - « retro » : noir et blanc façon vieille télévision ;
 * - « futur » : ville cyberpunk de nuit, néons partout ;
 * - « noel » : neige qui tombe, guirlande lumineuse, neige sur les cartes (la goutte part en traîneau).
 * Retaper le même mot remet le site normal. Les deux modes s'excluent.
 */
export default function RetroMode() {
  const [mode, setMode] = useState<Mode>(null);
  const [boot, setBoot] = useState(false);

  useEffect(() => {
    let current: Mode = null;
    try {
      const saved = sessionStorage.getItem("memora_theme");
      current = saved === "retro" || saved === "futur" || saved === "noel" ? saved : null;
      setMode(current);
    } catch {}
    const set = (m: Mode, anim = true) => {
      current = m;
      setMode(m);
      try {
        sessionStorage.setItem("memora_theme", m ?? "");
      } catch {}
      if (m && anim) {
        setBoot(true);
        setTimeout(() => setBoot(false), 1100);
      }
      window.dispatchEvent(new CustomEvent("memora:theme", { detail: m }));
    };
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : " ")).slice(-8);
      const word = typed.endsWith("noël") ? "noel" : WORDS.find((w) => typed.endsWith(w));
      if (!word) return;
      typed = "";
      set(current === word ? null : word);
    };
    // Une autre transformation de la goutte remet le site normal
    const off = () => current && set(null, false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("memora:retro-off", off);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("memora:retro-off", off);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("retro", mode === "retro");
    document.documentElement.classList.toggle("futur", mode === "futur");
    document.documentElement.classList.toggle("noel", mode === "noel");
  }, [mode]);

  if (mode === "retro") {
    return (
      <div className={boot ? "retro-tv boot" : "retro-tv"} aria-hidden="true">
        <span className="retro-noise" />
      </div>
    );
  }
  if (mode === "futur") {
    return (
      <>
        <div className="futur-city" aria-hidden="true">
          <City />
        </div>
        <div className={boot ? "futur-fx glitch" : "futur-fx"} aria-hidden="true" />
      </>
    );
  }
  if (mode === "noel") {
    return (
      <>
        <div className="noel-lights" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ left: `${(i + 0.5) * (100 / 28)}%`, animationDelay: `${(i % 4) * 0.5}s`, top: `${10 + Math.sin(i * 0.9) * 6}px` }} />
          ))}
        </div>
        <div className="noel-snow" aria-hidden="true">
          {FLAKES.map(([left, size, dur, delay, drift], i) => (
            <i key={i} style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s`, ["--drift" as string]: `${drift}px` }} />
          ))}
        </div>
        <div className="noel-ground" aria-hidden="true" />
        {boot && <div className="noel-flash" aria-hidden="true" />}
      </>
    );
  }
  return null;
}

// Flocons : [position %, taille px, durée s, délai s, dérive px] (fixes pour éviter le hasard au rendu)
const FLAKES: [number, number, number, number, number][] = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [r(1) * 100, 3 + Math.round(r(2) * 6), 7 + r(3) * 9, -r(4) * 16, (r(5) - 0.5) * 120];
});

/** Silhouette de ville cyberpunk : immeubles, fenêtres allumées, enseignes néon. */
function City() {
  // Immeubles : [x, largeur, hauteur, couleur de néon]
  const back: [number, number, number][] = [
    [0, 90, 260], [80, 70, 330], [140, 110, 220], [240, 60, 380], [290, 120, 280], [400, 80, 350], [470, 140, 240],
    [600, 70, 400], [660, 110, 300], [760, 90, 360], [840, 130, 250], [960, 70, 420], [1020, 120, 290], [1130, 90, 340],
    [1210, 140, 260], [1340, 80, 390], [1410, 120, 300], [1520, 100, 350], [1610, 140, 270], [1740, 80, 380], [1810, 110, 290],
  ];
  const front: [number, number, number, string][] = [
    [20, 120, 170, "#ff2bd6"], [150, 90, 230, "#00e5ff"], [250, 140, 150, "#a855f7"], [400, 100, 260, "#ff2bd6"],
    [510, 150, 180, "#00e5ff"], [670, 90, 240, "#facc15"], [770, 160, 160, "#ff2bd6"], [940, 110, 280, "#00e5ff"],
    [1060, 140, 190, "#a855f7"], [1210, 100, 250, "#ff2bd6"], [1320, 150, 170, "#00e5ff"], [1480, 110, 270, "#facc15"],
    [1600, 140, 180, "#ff2bd6"], [1750, 120, 230, "#00e5ff"],
  ];
  return (
    <svg viewBox="0 0 1920 520" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">
      <defs>
        <pattern id="fwin" width="18" height="22" patternUnits="userSpaceOnUse">
          <rect x="4" y="5" width="7" height="9" fill="#7df9ff" opacity=".55" />
        </pattern>
        <pattern id="fwin2" width="22" height="26" patternUnits="userSpaceOnUse">
          <rect x="5" y="6" width="9" height="11" fill="#ff8be8" opacity=".5" />
          <rect x="5" y="6" width="9" height="11" fill="#000" opacity=".35" transform="translate(11 0)" />
        </pattern>
        <linearGradient id="fglow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff2bd6" stopOpacity="0" />
          <stop offset="1" stopColor="#ff2bd6" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect x="0" y="300" width="1920" height="220" fill="url(#fglow)" />
      <g fill="#120f2e">
        {back.map(([x, w, h], i) => (
          <g key={i}>
            <rect x={x} y={520 - h} width={w} height={h} />
            <rect x={x + 6} y={530 - h} width={w - 12} height={h - 30} fill="url(#fwin)" opacity=".35" />
          </g>
        ))}
      </g>
      <g>
        {front.map(([x, w, h, c], i) => (
          <g key={i}>
            <rect x={x} y={520 - h} width={w} height={h} fill="#08071a" stroke={c} strokeOpacity=".55" strokeWidth="2" />
            <rect x={x + 8} y={534 - h} width={w - 16} height={h - 40} fill={i % 2 ? "url(#fwin2)" : "url(#fwin)"} opacity=".7" />
            {i % 3 === 0 && <rect className="f-sign" x={x + w / 2 - 22} y={540 - h} width="44" height="12" rx="3" fill={c} style={{ animationDelay: `${(i % 5) * 0.7}s` }} />}
            {i % 4 === 1 && <path d={`M${x + w / 2} ${520 - h} v-34`} stroke={c} strokeWidth="2" />}
            {i % 4 === 1 && <circle className="f-blink" cx={x + w / 2} cy={486 - h} r="4" fill="#ff3b3b" />}
          </g>
        ))}
      </g>
    </svg>
  );
}
