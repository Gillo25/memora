"use client";

/**
 * Décors de fond des easter eggs (fixés derrière le site) et petits éléments animés.
 * Dessins originaux en SVG ; les couleurs du site sont ajustées par les classes html.skin-*.
 */

export type SceneKind = "hero" | "evil" | "buff" | "dragon" | "astral" | "retro";

const rnd = (i: number, n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;

export default function ThemeScene({ kind }: { kind: SceneKind }) {
  return (
    <div className={`scene scene-${kind}`} aria-hidden="true">
      {kind === "hero" && <Hero />}
      {kind === "evil" && <Evil />}
      {kind === "buff" && <Buff />}
      {kind === "dragon" && <Dragon />}
      {kind === "astral" && <Astral />}
      {kind === "retro" && <Retro />}
    </div>
  );
}

const svgProps = { viewBox: "0 0 1920 1080", preserveAspectRatio: "xMidYMid slice", width: "100%", height: "100%" } as const;

/* ---------- Super Goutte : ciel de BD, ville, projecteurs et bulles ---------- */
function Hero() {
  const burst = (r: number, n = 14) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * Math.PI * 2;
      const rr = i % 2 ? r * 0.72 : r;
      return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
    }).join(" ");
  return (
    <>
      <svg {...svgProps} className="scene-svg">
        <defs>
          <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c4b5fd" />
            <stop offset=".55" stopColor="#e9d5ff" />
            <stop offset="1" stopColor="#fde68a" />
          </linearGradient>
          <pattern id="hs-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="9" cy="9" r="2.4" fill="#7c3aed" opacity=".14" />
          </pattern>
          <linearGradient id="hs-beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#fff7c2" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff7c2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#hs-sky)" />
        <g opacity=".35">
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={`M960 1080 L${960 + Math.cos((i / 24) * Math.PI) * -2400} ${1080 - Math.sin((i / 24) * Math.PI) * 2400} L${960 + Math.cos(((i + 0.45) / 24) * Math.PI) * -2400} ${1080 - Math.sin(((i + 0.45) / 24) * Math.PI) * 2400} Z`} fill="#fff" />
          ))}
        </g>
        <rect width="1920" height="1080" fill="url(#hs-dots)" />
        {/* Projecteurs qui dessinent l'étoile de Super Goutte dans le ciel */}
        <g className="hs-beams">
          <path d="M560 1000 L1180 230 L1300 260 L620 1010 Z" fill="url(#hs-beam)" />
          <path d="M1500 1000 L1180 230 L1300 260 L1540 1010 Z" fill="url(#hs-beam)" />
        </g>
        <g transform="translate(1240 240)">
          <circle r="92" fill="#fff7c2" opacity=".8" />
          <path d="M0 -60 l17 36 39 5 -29 27 8 39 -35 -19 -35 19 8 -39 -29 -27 39 -5 Z" fill="#7c3aed" opacity=".85" />
        </g>
        {/* Ville */}
        <g fill="#5b21b6">
          {[[0, 220], [110, 300], [200, 180], [300, 360], [420, 250], [520, 330], [640, 210], [760, 390], [880, 270], [1000, 340], [1120, 230], [1240, 410], [1360, 280], [1480, 350], [1600, 240], [1720, 320], [1820, 260]].map(([x, h], i) => (
            <g key={i}>
              <rect x={x} y={1080 - h} width={i % 3 ? 104 : 120} height={h} />
              {Array.from({ length: Math.floor(h / 46) }, (_, r) =>
                [0, 1, 2].map((c) => (rnd(i * 13 + r, c) > 0.45 ? <rect key={`${r}-${c}`} x={x + 16 + c * 30} y={1080 - h + 20 + r * 46} width="16" height="22" fill="#fde68a" opacity=".85" /> : null)),
              )}
            </g>
          ))}
        </g>
        {/* Bulles de BD */}
        {[
          [250, 210, "POW !", -10, "#f43f5e"],
          [1680, 180, "ZOOM !", 8, "#f59e0b"],
          [1740, 620, "WOW !", -6, "#22c55e"],
          [180, 640, "BAM !", 6, "#0ea5e9"],
        ].map(([x, y, t, r, c], i) => (
          <g key={i} className="hs-bubble" style={{ animationDelay: `${i * 0.6}s` }} transform={`translate(${x} ${y}) rotate(${r})`}>
            <polygon points={burst(110)} fill="#fff" stroke="#1f2937" strokeWidth="6" strokeLinejoin="round" />
            <polygon points={burst(84)} fill={String(c)} />
            <text textAnchor="middle" y="16" fontSize="46" fontWeight="900" fontStyle="italic" fill="#fff" stroke="#1f2937" strokeWidth="3" paintOrder="stroke" fontFamily="Roboto, sans-serif">
              {t}
            </text>
          </g>
        ))}
      </svg>
      <div className="scene-items hs-stars">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${rnd(i, 1) * 96}%`, top: `${rnd(i, 2) * 55}%`, animationDelay: `${-rnd(i, 3) * 3}s` }}>★</i>
        ))}
      </div>
    </>
  );
}

/* ---------- Goutte maléfique : nuit, lune rouge, château, chauves-souris, éclairs ---------- */
function Evil() {
  return (
    <>
      <svg {...svgProps} className="scene-svg">
        <defs>
          <radialGradient id="ev-sky" cx="70%" cy="25%" r="90%">
            <stop offset="0" stopColor="#4c0519" />
            <stop offset=".4" stopColor="#2e1065" />
            <stop offset="1" stopColor="#0a0014" />
          </radialGradient>
          <radialGradient id="ev-moon" cx="40%" cy="40%" r="60%">
            <stop offset="0" stopColor="#fecaca" />
            <stop offset=".55" stopColor="#ef4444" />
            <stop offset="1" stopColor="#7f1d1d" />
          </radialGradient>
          <linearGradient id="ev-fog" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a855f7" stopOpacity="0" />
            <stop offset="1" stopColor="#a855f7" stopOpacity=".45" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#ev-sky)" />
        {Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={rnd(i, 1) * 1920} cy={rnd(i, 2) * 600} r={rnd(i, 3) * 1.8 + 0.4} fill="#f5d0fe" opacity={0.3 + rnd(i, 4) * 0.5} />
        ))}
        <circle cx="1380" cy="270" r="190" fill="#ef4444" opacity=".18" />
        <circle cx="1380" cy="270" r="140" fill="url(#ev-moon)" />
        <circle cx="1330" cy="240" r="22" fill="#b91c1c" opacity=".4" />
        <circle cx="1420" cy="310" r="30" fill="#b91c1c" opacity=".35" />
        <circle cx="1400" cy="210" r="12" fill="#b91c1c" opacity=".4" />
        {/* Colline et château */}
        <path d="M980 1080 C1100 860 1260 780 1420 790 C1600 800 1760 880 1920 860 L1920 1080 Z" fill="#12021f" />
        <g fill="#12021f" transform="translate(1300 520)">
          <rect x="40" y="110" width="260" height="170" />
          <rect x="0" y="40" width="70" height="240" />
          <rect x="270" y="20" width="70" height="260" />
          <rect x="140" y="0" width="70" height="280" />
          <path d="M-10 40 L35 -40 L80 40 Z M260 20 L305 -70 L350 20 Z M130 0 L175 -90 L220 0 Z" />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={60 + k * 60} y="96" width="22" height="16" />)}
          <rect x="155" y="60" width="16" height="26" fill="#facc15" className="ev-window" />
          <rect x="22" y="110" width="14" height="22" fill="#facc15" className="ev-window" style={{ animationDelay: "1.3s" }} />
          <rect x="290" y="90" width="14" height="22" fill="#facc15" className="ev-window" style={{ animationDelay: "2.1s" }} />
          <path d="M150 280 v-60 a26 26 0 0 1 52 0 v60 Z" fill="#000" />
        </g>
        {/* Arbre mort */}
        <path d="M150 1080 C170 940 160 860 120 780 M140 880 C90 840 70 800 40 790 M150 830 C200 790 230 760 280 750 M128 800 C120 740 140 700 170 680 M210 775 C230 740 240 720 270 700" stroke="#12021f" strokeWidth="22" strokeLinecap="round" fill="none" />
        <path d="M0 1080 C200 990 400 1010 640 1040 C820 1060 920 1040 1000 1080 Z" fill="#12021f" />
        <rect y="800" width="1920" height="280" fill="url(#ev-fog)" className="ev-fog" />
      </svg>
      <div className="scene-items ev-bats">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg key={i} viewBox="0 0 60 26" width={44 + i * 6} style={{ top: `${12 + i * 9}%`, animationDelay: `${i * 3.1}s`, animationDuration: `${13 + i * 2}s` }}>
            <path className="ev-bat" d="M30 12 C26 4 18 2 8 6 C12 8 12 12 10 14 C16 12 20 14 22 18 C24 14 26 14 30 16 C34 14 36 14 38 18 C40 14 44 12 50 14 C48 12 48 8 52 6 C42 2 34 4 30 12 Z" fill="#0a0014" />
          </svg>
        ))}
      </div>
      <svg className="ev-web left" viewBox="0 0 160 160" width="160" height="160">
        <g stroke="#e9d5ff" strokeWidth="1.4" fill="none" opacity=".55">
          <path d="M0 0 L160 40 M0 0 L120 120 M0 0 L40 160 M0 0 L90 150 M0 0 L150 90" />
          {[30, 60, 95, 130].map((r) => <path key={r} d={`M${r * 0.98} ${r * 0.25} Q${r * 0.7} ${r * 0.5} ${r * 0.75} ${r * 0.75} Q${r * 0.5} ${r * 0.7} ${r * 0.25} ${r * 0.98}`} />)}
        </g>
        <path d="M120 120 v20" stroke="#e9d5ff" strokeWidth="1" opacity=".6" />
        <circle cx="120" cy="146" r="7" fill="#0a0014" stroke="#e9d5ff" strokeWidth="1" />
      </svg>
      <span className="ev-flash" />
    </>
  );
}

/* ---------- Goutte musclée : salle de sport, affiches, haltères, chrono ---------- */
function Buff() {
  const dumbbell = (x: number, y: number, s = 1, c = "#334155") => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-60" y="-6" width="120" height="12" rx="4" fill="#94a3b8" />
      <rect x="-70" y="-28" width="22" height="56" rx="6" fill={c} />
      <rect x="48" y="-28" width="22" height="56" rx="6" fill={c} />
      <rect x="-86" y="-20" width="18" height="40" rx="5" fill={c} />
      <rect x="68" y="-20" width="18" height="40" rx="5" fill={c} />
    </g>
  );
  const poster = (x: number, y: number, r: number, bg: string, l1: string, l2: string) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-130" y="-170" width="260" height="340" fill="#fff" stroke="#1f2937" strokeWidth="5" />
      <rect x="-116" y="-156" width="232" height="312" fill={bg} />
      <text textAnchor="middle" y="-40" fontSize="44" fontWeight="900" fontStyle="italic" fill="#fff" fontFamily="Roboto, sans-serif">{l1}</text>
      <text textAnchor="middle" y="20" fontSize="44" fontWeight="900" fontStyle="italic" fill="#fff" fontFamily="Roboto, sans-serif">{l2}</text>
      <path d="M-60 80 h120" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="-118" cy="-158" r="7" fill="#ef4444" />
      <circle cx="118" cy="-158" r="7" fill="#ef4444" />
    </g>
  );
  return (
    <svg {...svgProps} className="scene-svg">
      <defs>
        <pattern id="bf-brick" width="120" height="60" patternUnits="userSpaceOnUse">
          <rect width="120" height="60" fill="#fdf2e9" />
          <path d="M0 0 H120 M0 30 H120 M60 0 V30 M0 30 V60 M120 30 V60" stroke="#f3dcc8" strokeWidth="3" />
        </pattern>
        <pattern id="bf-floor" width="160" height="40" patternUnits="userSpaceOnUse">
          <rect width="160" height="40" fill="#b45309" />
          <path d="M0 0 H160 M80 0 V40" stroke="#92400e" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="1920" height="1080" fill="url(#bf-brick)" />
      <rect y="560" width="1920" height="60" fill="#f97316" />
      <rect y="620" width="1920" height="14" fill="#1f2937" />
      {poster(260, 330, -4, "#f97316", "NO PAIN", "NO BRAIN")}
      {poster(1660, 320, 3, "#0f172a", "+1 PAGE", "PAR JOUR")}
      {/* Tableau des records */}
      <g transform="translate(1260 300)">
        <rect x="-150" y="-110" width="300" height="220" rx="10" fill="#1f2937" stroke="#a16207" strokeWidth="10" />
        <text x="-120" y="-55" fontSize="30" fontWeight="800" fill="#fef3c7" fontFamily="Roboto, sans-serif">RECORDS</text>
        <text x="-120" y="-5" fontSize="26" fill="#e5e7eb" fontFamily="Roboto, sans-serif">Livres lus ..... 12</text>
        <text x="-120" y="40" fontSize="26" fill="#e5e7eb" fontFamily="Roboto, sans-serif">Pages ......... 340</text>
        <text x="-120" y="85" fontSize="26" fill="#fde047" fontFamily="Roboto, sans-serif">Objectif : TOUT !</text>
      </g>
      {/* Horloge-chrono */}
      <g transform="translate(700 260)">
        <circle r="92" fill="#fff" stroke="#1f2937" strokeWidth="10" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -78 v14" stroke="#1f2937" strokeWidth="5" transform={`rotate(${i * 30})`} />)}
        <path d="M0 0 V-50" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" />
        <path className="bf-hand" d="M0 10 V-72" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
        <circle r="7" fill="#ef4444" />
        <rect x="-14" y="-122" width="28" height="22" rx="4" fill="#1f2937" />
      </g>
      {/* Sol, rack et matériel */}
      <rect y="900" width="1920" height="180" fill="url(#bf-floor)" />
      <rect y="890" width="1920" height="12" fill="#78350f" />
      <g transform="translate(1440 760)">
        <rect x="-10" y="0" width="420" height="16" rx="6" fill="#475569" />
        <rect x="-10" y="80" width="420" height="16" rx="6" fill="#475569" />
        <rect x="0" y="0" width="16" height="140" fill="#334155" />
        <rect x="384" y="0" width="16" height="140" fill="#334155" />
        {[60, 160, 260, 340].map((x, i) => <g key={x}>{dumbbell(x, -16, 0.42 + i * 0.05, i % 2 ? "#f97316" : "#334155")}</g>)}
        {[80, 200, 310].map((x, i) => <g key={x}>{dumbbell(x, 64, 0.5, i === 1 ? "#ef4444" : "#334155")}</g>)}
      </g>
      {/* Barre au sol avec gros disques */}
      <g transform="translate(560 930)">
        <rect x="-300" y="-8" width="600" height="16" rx="6" fill="#94a3b8" />
        <circle cx="-240" r="80" fill="#1f2937" />
        <circle cx="-240" r="22" fill="#94a3b8" />
        <circle cx="240" r="80" fill="#1f2937" />
        <circle cx="240" r="22" fill="#94a3b8" />
        <circle cx="-180" r="56" fill="#f97316" />
        <circle cx="180" r="56" fill="#f97316" />
      </g>
      {/* Kettlebell et gourde */}
      <g transform="translate(1080 940)">
        <path d="M-30 -60 a30 30 0 0 1 60 0" stroke="#1f2937" strokeWidth="14" fill="none" />
        <circle r="48" fill="#1f2937" />
        <text textAnchor="middle" y="12" fontSize="30" fontWeight="900" fill="#f97316" fontFamily="Roboto, sans-serif">16</text>
      </g>
      <g transform="translate(1260 920)">
        <rect x="-22" y="-80" width="44" height="110" rx="14" fill="#0ea5e9" />
        <rect x="-14" y="-98" width="28" height="22" rx="5" fill="#1f2937" />
        <rect x="-22" y="-40" width="44" height="18" fill="#fff" opacity=".6" />
      </g>
    </svg>
  );
}

/* ---------- Goutte Dragon : montagnes à l'encre, temple, dragon dans les nuages, lanternes ---------- */
function Dragon() {
  const cloud = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fffaf0" stroke="#94a3b8" strokeWidth="3">
      <path d="M-120 0 C-120 -40 -70 -50 -50 -30 C-40 -70 20 -70 30 -34 C50 -60 110 -50 110 -10 C140 -10 150 20 120 30 L-110 30 C-150 30 -150 0 -120 0 Z" />
      <path d="M-40 0 C-30 -14 -10 -14 0 0 M40 -6 C50 -20 70 -20 80 -6" fill="none" />
    </g>
  );
  // Corps du dragon : courbe sinueuse avec écailles
  const spine = "M-80 420 C120 300 260 520 460 400 C660 280 760 460 960 380 C1120 316 1220 220 1380 250";
  return (
    <>
      <svg {...svgProps} className="scene-svg">
        <defs>
          <linearGradient id="dg-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f8f1e2" />
            <stop offset="1" stopColor="#e7dcc5" />
          </linearGradient>
          <linearGradient id="dg-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f8f1e2" stopOpacity="0" />
            <stop offset=".5" stopColor="#f8f1e2" stopOpacity=".9" />
            <stop offset="1" stopColor="#f8f1e2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#dg-sky)" />
        <circle cx="1560" cy="230" r="110" fill="#ef4444" opacity=".75" />
        {/* Montagnes à l'encre (3 plans) */}
        <path d="M0 760 L180 520 L300 640 L480 380 L640 600 L780 470 L960 700 L1120 420 L1300 640 L1460 500 L1640 690 L1800 540 L1920 620 L1920 1080 L0 1080 Z" fill="#94a3b8" opacity=".55" />
        <rect y="600" width="1920" height="180" fill="url(#dg-mist)" />
        <path d="M0 880 L140 700 L260 790 L420 600 L560 820 L700 680 L900 900 L1080 660 L1240 860 L1400 720 L1560 900 L1720 740 L1920 860 L1920 1080 L0 1080 Z" fill="#475569" opacity=".7" />
        <rect y="800" width="1920" height="160" fill="url(#dg-mist)" />
        {/* Temple sur le pic */}
        <g transform="translate(1080 560)" fill="#1e293b">
          <path d="M-90 0 Q0 -30 90 0 L70 8 Q0 -14 -70 8 Z" />
          <rect x="-50" y="8" width="100" height="44" />
          <path d="M-120 60 Q0 20 120 60 L96 70 Q0 44 -96 70 Z" />
          <rect x="-70" y="70" width="140" height="70" />
          <rect x="-14" y="96" width="28" height="44" fill="#ef4444" />
          <path d="M0 -22 v-34" stroke="#1e293b" strokeWidth="5" />
        </g>
        <path d="M0 1080 L0 960 L200 880 L380 980 L560 900 L760 1010 L960 930 L1160 1020 L1380 920 L1600 1000 L1800 930 L1920 980 L1920 1080 Z" fill="#1e293b" opacity=".85" />
        {/* Dragon serpentin dans les nuages */}
        <g className="dg-dragon">
          <path d={spine} stroke="#1d4ed8" strokeWidth="46" fill="none" strokeLinecap="round" />
          <path d={spine} stroke="#60a5fa" strokeWidth="30" fill="none" strokeLinecap="round" strokeDasharray="2 26" />
          <path d={spine} stroke="#fde68a" strokeWidth="8" fill="none" strokeLinecap="round" transform="translate(0 16)" opacity=".85" />
          <g transform="translate(1380 250) rotate(-10)">
            <path d="M0 -30 C40 -46 90 -40 110 -14 C120 0 110 18 84 22 L20 30 C0 30 -10 10 0 -30 Z" fill="#1d4ed8" />
            <path d="M84 22 C96 34 112 34 122 28" stroke="#1d4ed8" strokeWidth="8" fill="none" strokeLinecap="round" />
            <circle cx="64" cy="-14" r="8" fill="#fde68a" />
            <circle cx="66" cy="-14" r="3.5" fill="#1e293b" />
            <path d="M30 -34 C20 -70 0 -84 -20 -90 M46 -38 C46 -74 30 -96 16 -108" stroke="#fde68a" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M110 -6 C150 -20 180 -10 200 -30 M108 8 C150 10 170 30 196 26" stroke="#93c5fd" strokeWidth="4" fill="none" strokeLinecap="round" className="dg-whisker" />
          </g>
          {[[300, 395], [760, 380]].map(([x, y]) => (
            <path key={x} d={`M${x} ${y} l-30 40 l14 -4 l-8 20 l20 -24 l-12 2 Z`} fill="#1d4ed8" />
          ))}
        </g>
        {cloud(280, 360, 1.1)}
        {cloud(900, 330, 0.9)}
        {cloud(1500, 420, 1.2)}
        {/* Bambous */}
        <g stroke="#3f6212" strokeWidth="16" strokeLinecap="round">
          {[40, 90, 1860].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 1080 V${120 + i * 80}`} />
              {[300, 500, 700, 900].map((y) => <path key={y} d={`M${x - 10} ${y + i * 40} h20`} stroke="#1a2e05" strokeWidth="6" />)}
            </g>
          ))}
        </g>
      </svg>
      <div className="scene-items dg-lanterns">
        {[8, 26, 74, 92].map((left, i) => (
          <span key={left} className="dg-lantern" style={{ left: `${left}%`, animationDelay: `${i * 0.5}s`, ["--len" as string]: `${40 + (i % 2) * 40}px` }}>
            <svg viewBox="0 0 60 90" width="46">
              <rect x="22" y="0" width="16" height="8" fill="#1f2937" />
              <ellipse cx="30" cy="44" rx="28" ry="34" fill="#dc2626" />
              <path d="M30 10 V78 M14 16 C6 40 6 50 14 72 M46 16 C54 40 54 50 46 72" stroke="#991b1b" strokeWidth="2.5" fill="none" />
              <rect x="20" y="76" width="20" height="8" fill="#1f2937" />
              <path d="M26 84 V90 M30 84 V92 M34 84 V90" stroke="#facc15" strokeWidth="2" />
              <ellipse cx="30" cy="44" rx="12" ry="18" fill="#fde68a" opacity=".35" />
            </svg>
          </span>
        ))}
      </div>
    </>
  );
}

/* ---------- Goutte Astrale : espace, nébuleuses, planètes, constellations ---------- */
function Astral() {
  return (
    <>
      <svg {...svgProps} className="scene-svg">
        <defs>
          <radialGradient id="as-sky" cx="50%" cy="40%" r="80%">
            <stop offset="0" stopColor="#1e1b4b" />
            <stop offset=".6" stopColor="#0b0a24" />
            <stop offset="1" stopColor="#020617" />
          </radialGradient>
          <radialGradient id="as-neb1" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#a855f7" stopOpacity=".5" />
            <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="as-neb2" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#22d3ee" stopOpacity=".35" />
            <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="as-planet" cx="35%" cy="35%" r="70%">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset=".6" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#7c2d12" />
          </radialGradient>
          <radialGradient id="as-moon" cx="35%" cy="35%" r="70%">
            <stop offset="0" stopColor="#e0f2fe" />
            <stop offset="1" stopColor="#3b82f6" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#as-sky)" />
        <ellipse cx="420" cy="300" rx="620" ry="300" fill="url(#as-neb1)" />
        <ellipse cx="1500" cy="780" rx="600" ry="280" fill="url(#as-neb2)" />
        {Array.from({ length: 180 }, (_, i) => (
          <circle key={i} cx={rnd(i, 1) * 1920} cy={rnd(i, 2) * 1080} r={rnd(i, 3) * 1.8 + 0.3} fill="#fff" opacity={0.35 + rnd(i, 4) * 0.6} className={i % 9 === 0 ? "as-tw" : undefined} style={i % 9 === 0 ? { animationDelay: `${-rnd(i, 5) * 3}s` } : undefined} />
        ))}
        {/* Planète à anneaux */}
        <g transform="translate(1560 260) rotate(-18)">
          <ellipse rx="200" ry="44" fill="none" stroke="#fcd34d" strokeWidth="10" opacity=".6" />
          <circle r="110" fill="url(#as-planet)" />
          <path d="M-200 0 A200 44 0 0 0 200 0" fill="none" stroke="#fde68a" strokeWidth="10" opacity=".85" />
        </g>
        <circle cx="300" cy="860" r="60" fill="url(#as-moon)" />
        <circle cx="282" cy="846" r="10" fill="#1e3a8a" opacity=".25" />
        {/* Constellations */}
        <g stroke="#bae6fd" strokeWidth="1.5" opacity=".6" fill="#e0f2fe">
          <path d="M760 160 L860 210 L950 180 L1040 250 L1000 330" fill="none" />
          {[[760, 160], [860, 210], [950, 180], [1040, 250], [1000, 330]].map(([x, y]) => <circle key={`${x}`} cx={x} cy={y} r="4" />)}
          <path d="M1080 820 L1180 760 L1270 800 L1240 900 L1130 920 Z" fill="none" />
          {[[1080, 820], [1180, 760], [1270, 800], [1240, 900], [1130, 920]].map(([x, y]) => <circle key={`${x}`} cx={x} cy={y} r="4" />)}
        </g>
      </svg>
      <div className="scene-items as-shooting">
        {[0, 1, 2].map((i) => <i key={i} style={{ top: `${8 + i * 18}%`, left: `${30 + i * 22}%`, animationDelay: `${i * 2.7}s` }} />)}
      </div>
    </>
  );
}

/* ---------- Rétro : salon d'antan (papier peint, horloge à balancier, radio, cadre) ---------- */
function Retro() {
  return (
    <svg {...svgProps} className="scene-svg">
      <defs>
        <pattern id="rt-paper" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#efe6d4" />
          <path d="M40 8 L56 40 L40 72 L24 40 Z" fill="none" stroke="#d6c7a8" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="5" fill="#d6c7a8" />
          <circle cx="0" cy="0" r="4" fill="#d6c7a8" />
          <circle cx="80" cy="80" r="4" fill="#d6c7a8" />
        </pattern>
        <pattern id="rt-wood" width="200" height="60" patternUnits="userSpaceOnUse">
          <rect width="200" height="60" fill="#8b6b4a" />
          <path d="M0 0 H200 M120 0 V60" stroke="#6b5036" strokeWidth="3" />
          <path d="M10 30 C60 24 100 36 180 28" stroke="#7a5c3f" strokeWidth="2" fill="none" />
        </pattern>
      </defs>
      <rect width="1920" height="1080" fill="url(#rt-paper)" />
      {/* Lambris */}
      <rect y="700" width="1920" height="230" fill="#c8b18f" />
      <rect y="694" width="1920" height="16" fill="#8b6b4a" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={30 + i * 162} y="730" width="130" height="170" fill="none" stroke="#a88f6b" strokeWidth="4" />)}
      <rect y="930" width="1920" height="150" fill="url(#rt-wood)" />
      {/* Cadre : portrait d'une goutte moustachue */}
      <g transform="translate(330 330)">
        <rect x="-120" y="-150" width="240" height="300" fill="#a16207" />
        <rect x="-100" y="-130" width="200" height="260" fill="#e7dcc5" />
        <path d="M0 -70 C20 -60 30 -76 32 -96 C40 -70 60 -30 60 10 C60 50 34 74 0 74 C-34 74 -60 50 -60 10 C-60 -30 -30 -62 0 -70 Z" fill="#8aa1b1" />
        <circle cx="-18" cy="6" r="7" fill="#1f2937" />
        <circle cx="18" cy="6" r="7" fill="#1f2937" />
        <path d="M-24 34 C-12 24 -4 26 0 32 C4 26 12 24 24 34 C12 40 4 38 0 36 C-4 38 -12 40 -24 34 Z" fill="#f9fafb" stroke="#6b7280" />
        <path d="M-30 -60 h60 v14 h-60 Z M-20 -100 h40 v40 h-40 Z" fill="#1f2937" />
      </g>
      {/* Horloge à balancier */}
      <g transform="translate(1560 160)">
        <rect x="-80" y="0" width="160" height="680" rx="14" fill="#6b4a2f" />
        <circle cy="110" r="64" fill="#f8f1e2" stroke="#3f2a19" strokeWidth="8" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 56 v10" stroke="#3f2a19" strokeWidth="4" transform={`rotate(${i * 30} 0 110)`} />)}
        <path d="M0 110 L0 70 M0 110 L28 120" stroke="#1f2937" strokeWidth="5" strokeLinecap="round" />
        <rect x="-50" y="220" width="100" height="400" rx="8" fill="#3f2a19" />
        <g className="rt-pendulum">
          <path d="M0 230 V520" stroke="#d4a017" strokeWidth="5" />
          <circle cy="540" r="30" fill="#d4a017" stroke="#a16207" strokeWidth="4" />
        </g>
      </g>
      {/* Radio sur une console */}
      <g transform="translate(960 600)">
        <rect x="-260" y="70" width="520" height="24" fill="#6b4a2f" />
        <rect x="-240" y="94" width="20" height="230" fill="#6b4a2f" />
        <rect x="220" y="94" width="20" height="230" fill="#6b4a2f" />
        <path d="M-150 70 V-80 C-150 -150 150 -150 150 -80 V70 Z" fill="#8b5a2b" stroke="#5c3a1a" strokeWidth="6" />
        <path d="M-110 -40 C-110 -100 110 -100 110 -40 V10 H-110 Z" fill="#d6c7a8" />
        {[-80, -50, -20, 10, 40, 70].map((x) => <path key={x} d={`M${x} -70 V8`} stroke="#8b6b4a" strokeWidth="4" />)}
        <rect x="-110" y="22" width="220" height="20" rx="4" fill="#f8f1e2" stroke="#5c3a1a" strokeWidth="3" />
        <circle cx="-70" cy="58" r="10" fill="#3f2a19" />
        <circle cx="70" cy="58" r="10" fill="#3f2a19" />
      </g>
    </svg>
  );
}
