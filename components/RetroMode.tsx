"use client";

import { useEffect, useState } from "react";
import Mascot from "./Mascot";
import ThemeScene from "./ThemeScenes";

type Mode = "retro" | "futur" | "noel" | "japan" | null;
// Mot à taper → mode
const WORDS: [string, Exclude<Mode, null>][] = [["retro", "retro"], ["futur", "futur"], ["noel", "noel"], ["noël", "noel"], ["japon", "japan"]];

/**
 * Easter eggs de thème, sur tout le site (taper le mot hors d'un champ de texte) :
 * - « retro » : noir et blanc façon vieille télévision ;
 * - « futur » : ville cyberpunk de nuit, néons partout ;
 * - « japon » : la goutte samouraï tranche la page en deux, qui s'ouvre sur le Japon rouge et blanc (soleil levant, mont Fuji, pagode, torii, pétales de cerisier) ;
 * - « noel » : neige qui tombe, guirlande lumineuse, neige sur les cartes (la goutte part en traîneau).
 * Retaper le même mot remet le site normal. Les deux modes s'excluent.
 */
export default function RetroMode() {
  const [mode, setMode] = useState<Mode>(null);
  const [boot, setBoot] = useState(false);
  const [intro, setIntro] = useState<null | "enter" | "cut">(null);

  useEffect(() => {
    let current: Mode = null;
    try {
      const saved = sessionStorage.getItem("memora_theme");
      current = saved === "retro" || saved === "futur" || saved === "noel" || saved === "japan" ? saved : null;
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
      const word = WORDS.find(([w]) => typed.endsWith(w))?.[1];
      if (!word) return;
      typed = "";
      if (word === "japan" && current !== "japan") openJapan();
      else set(current === word ? null : word);
    };
    /** La goutte samouraï surgit, donne un coup de sabre : la page se coupe en deux et s'ouvre sur le Japon. */
    let running = false;
    const openJapan = async () => {
      if (running) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return set("japan", false);
      running = true;
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      setIntro("enter");
      await wait(720);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const tan = Math.tan((18 * Math.PI) / 180);
      const yL = h / 2 + (w / 2) * tan;
      const yR = h / 2 - (w / 2) * tan;
      // Copie de la page actuelle, coupée en deux le long du coup de sabre
      const split = document.createElement("div");
      split.className = "japan-split";
      split.setAttribute("aria-hidden", "true");
      const halves = [`polygon(0 0, ${w}px 0, ${w}px ${yR}px, 0 ${yL}px)`, `polygon(0 ${yL}px, ${w}px ${yR}px, ${w}px ${h}px, 0 ${h}px)`].map((clip) => {
        const half = document.createElement("div");
        half.className = "japan-half";
        half.style.clipPath = clip;
        const page = document.createElement("div");
        page.className = "japan-page";
        page.style.top = `${-window.scrollY}px`;
        for (const c of Array.from(document.body.children)) {
          if (c.matches("script, style, link, .japan-split, .japan-intro, .japan-cut")) continue;
          page.appendChild(c.cloneNode(true));
        }
        half.appendChild(page);
        split.appendChild(half);
        return half;
      });
      document.body.appendChild(split);
      setIntro("cut");
      set("japan", false);
      // Les deux moitiés glissent de part et d'autre de la coupure
      const ease = "cubic-bezier(.55, 0, .7, .4)";
      halves[0].animate([{ transform: "none" }, { transform: "translate(0, 0) rotate(0)", offset: 0.22 }, { transform: `translate(${-w * 0.35}px, ${-h * 0.9}px) rotate(-7deg)` }], { duration: 1400, easing: ease, fill: "forwards" });
      await halves[1].animate([{ transform: "none" }, { transform: "translate(0, 0) rotate(0)", offset: 0.22 }, { transform: `translate(${w * 0.35}px, ${h * 0.9}px) rotate(7deg)` }], { duration: 1400, easing: ease, fill: "forwards" }).finished.catch(() => {});
      split.remove();
      await wait(500);
      setIntro(null);
      running = false;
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
    document.documentElement.classList.toggle("japan", mode === "japan");
  }, [mode]);

  const introEl = intro && (
    <>
      <div className="japan-intro" aria-hidden="true">
        <span className="japan-shout">Ikuzo !</span>
        <div className="japan-hero">
          <Mascot samurai mood={intro === "cut" ? "happy" : "talk"} size={260} follow={false} />
        </div>
      </div>
      {intro === "cut" && <div className="japan-cut" aria-hidden="true" />}
    </>
  );
  return (
    <>
      {introEl}
      {renderMode()}
    </>
  );

  function renderMode() {
  if (mode === "retro") {
    return (
      <>
        <ThemeScene kind="retro" />
        <div className={boot ? "retro-tv boot" : "retro-tv"} aria-hidden="true">
          <span className="retro-noise" />
        </div>
      </>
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
  if (mode === "japan") {
    return (
      <>
        <div className="japan-scene" aria-hidden="true">
          <JapanScene />
        </div>
        <div className="japan-petals" aria-hidden="true">
          {FLAKES.slice(0, 34).map(([left, size, dur, delay, drift], i) => (
            <i key={i} style={{ left: `${left}%`, width: size + 7, height: size + 4, animationDuration: `${dur + 3}s`, animationDelay: `${delay}s`, ["--drift" as string]: `${drift * 1.6}px` }} />
          ))}
        </div>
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
}

// Flocons : [position %, taille px, durée s, délai s, dérive px] (fixes pour éviter le hasard au rendu)
const FLAKES: [number, number, number, number, number][] = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [r(1) * 100, 3 + Math.round(r(2) * 6), 7 + r(3) * 9, -r(4) * 16, (r(5) - 0.5) * 120];
});

/** Paysage japonais : soleil levant, mont Fuji, collines, pagode, torii et branche de cerisier. */
function JapanScene() {
  return (
    <svg viewBox="0 0 1920 560" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">
      <circle cx="1240" cy="250" r="150" fill="#d7263d" opacity=".85" />
      {/* mont Fuji */}
      <path d="M560 560 L930 170 C950 150 990 150 1010 170 L1380 560 Z" fill="#c7d3e3" />
      <path d="M930 170 C950 150 990 150 1010 170 L1062 226 L1032 216 L1010 236 L984 214 L956 238 L934 214 L898 228 Z" fill="#fff" />
      <path d="M0 560 C220 430 420 470 640 500 C860 530 1060 450 1300 470 C1540 490 1720 420 1920 450 L1920 560 Z" fill="#e8b4bc" opacity=".55" />
      <path d="M0 560 C260 480 520 520 760 540 C1100 566 1400 500 1920 520 L1920 560 Z" fill="#f3d5d9" />
      {/* pagode */}
      <g fill="#7a1020" transform="translate(250 230)">
        <rect x="56" y="60" width="8" height="270" />
        <path d="M-10 100 Q60 70 130 100 L110 108 Q60 92 10 108 Z" />
        <rect x="20" y="108" width="80" height="40" />
        <path d="M-24 160 Q60 124 144 160 L122 170 Q60 150 -2 170 Z" />
        <rect x="14" y="170" width="92" height="44" />
        <path d="M-38 226 Q60 184 158 226 L134 236 Q60 214 -14 236 Z" />
        <rect x="8" y="236" width="104" height="94" />
        <rect x="46" y="280" width="28" height="50" fill="#f3d5d9" />
      </g>
      {/* torii */}
      <g fill="#c8102e" transform="translate(1560 330)">
        <path d="M-20 0 Q110 -22 240 0 L236 18 Q110 0 -16 18 Z" />
        <rect x="6" y="40" width="208" height="14" />
        <rect x="34" y="14" width="18" height="216" />
        <rect x="168" y="14" width="18" height="216" />
        <rect x="100" y="18" width="20" height="24" />
      </g>
      {/* branche de cerisier */}
      <g transform="translate(1920 0) scale(-1 1)">
        <path d="M0 40 C120 60 200 40 300 90 C360 120 400 110 460 100 M200 60 C230 20 260 10 300 0 M300 90 C320 140 360 160 400 170" stroke="#4a2c2a" strokeWidth="10" fill="none" strokeLinecap="round" />
        {[[120, 56], [190, 44], [250, 22], [290, 6], [300, 90], [350, 112], [410, 104], [456, 96], [330, 140], [390, 166]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="7" ry="11" cy="-9" fill="#ffc0cf" transform={`rotate(${a + i * 9})`} />)}
            <circle r="4" fill="#e11d74" />
          </g>
        ))}
      </g>
    </svg>
  );
}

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
