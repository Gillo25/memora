"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Mascotte de Memora, dessinée en SVG pour animer chaque partie.
 * Ses yeux suivent la souris (ou le doigt sur téléphone), elle cligne des yeux,
 * et change d'expression selon son état.
 */
export type MascotMood = "idle" | "happy" | "talk" | "think" | "sleep" | "surprise" | "oops";
export type DragonPose = "guard" | "punchL" | "punchR" | "kick" | "highkick";

// « Goutte Dragon » : position des poings (bras) et des pieds (jambes) pour chaque mouvement
const SHOULDER = { l: [40, 156], r: [160, 156] };
const HIP = { l: [80, 190], r: [122, 188] };
const POSES: Record<DragonPose, { la: number[]; ra: number[]; ll: number[]; rl: number[] }> = {
  guard: { la: [58, 160], ra: [146, 152], ll: [62, 218], rl: [138, 218] },
  punchL: { la: [-34, 140], ra: [148, 152], ll: [56, 218], rl: [140, 218] },
  punchR: { la: [54, 162], ra: [236, 138], ll: [60, 218], rl: [144, 218] },
  kick: { la: [52, 152], ra: [150, 146], ll: [78, 220], rl: [240, 168] },
  highkick: { la: [-6, 184], ra: [198, 128], ll: [86, 222], rl: [214, -40] },
};

// Couleurs : goutte normale (bleue) ou « Goutte maléfique » (rouge, noir, violet)
const BLUE = { b0: "#8be6ff", b1: "#2fb4ff", b2: "#0a6cf0", l0: "#9eeaff", l1: "#1c95f5", cheek: "#7fd6ff", mouth: "#0b4fae", eyeLine: "#3d9cff", shine: "#cfeeff" };
const OLD = { b0: "#f3f4f6", b1: "#a8b0bb", b2: "#4b5563", l0: "#e5e7eb", l1: "#6b7280", cheek: "#d1d5db", mouth: "#374151", eyeLine: "#6b7280", shine: "#f9fafb" };
const ROBOT = { b0: "#f1f5f9", b1: "#94a3b8", b2: "#1e293b", l0: "#cbd5e1", l1: "#475569", cheek: "#22d3ee", mouth: "#0f172a", eyeLine: "#22d3ee", shine: "#a5f3fc" };
const ASTRAL = { b0: "#eafcff", b1: "#38bdf8", b2: "#1e1b8f", l0: "#c7f0ff", l1: "#4f46e5", cheek: "#a5b4fc", mouth: "#1e1b4b", eyeLine: "#38bdf8", shine: "#ffffff" };
const EVIL = { b0: "#ff6b81", b1: "#c0123c", b2: "#2a0a2e", l0: "#a855f7", l1: "#3b0764", cheek: "#a21caf", mouth: "#1a0012", eyeLine: "#ff2d55", shine: "#ff8fa3" };

/**
 * buff : « Goutte musclée » (biceps, bandeau de sport) ; lift : bras levés pour soulever un poids.
 */
export default function Mascot({
  mood = "idle",
  size = 96,
  follow = true,
  hero = false,
  evil = false,
  buff = false,
  lift = false,
  dragon = false,
  pose = "guard",
  old = false,
  robot = false,
  santa = false,
  brush,
  samurai = false,
  astral = false,
}: {
  mood?: MascotMood;
  size?: number;
  follow?: boolean;
  hero?: boolean;
  evil?: boolean;
  buff?: boolean;
  lift?: boolean;
  dragon?: boolean;
  pose?: DragonPose;
  old?: boolean; // « Goutte rétro » : grise, vieille, avec une canne
  robot?: boolean; // « Goutte du futur » : robot métallique à visière lumineuse
  santa?: boolean; // « Goutte de Noël » : habit rouge, bonnet, barbe blanche
  astral?: boolean; // « Goutte Astrale » (forme ultime) : corps cosmique, ailes de lumière, auréole
  samurai?: boolean; // « Goutte samouraï » : casque, armure rouge et noire, sabre
  brush?: string; // tient un pinceau (couleur de la peinture) ; la pointe est en bas à droite (194, 204)
}) {
  const id = useId().replace(/:/g, "");
  const root = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const face = useRef<SVGGElement>(null);
  const [blink, setBlink] = useState(false);

  // Clignement des yeux à intervalles irréguliers (parfois deux fois de suite)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        if (Math.random() < 0.25) setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 120); }, 280);
        next();
      }, 2200 + Math.random() * 3500);
    };
    next();
    return () => clearTimeout(t);
  }, []);

  // Le regard suit la souris ou le doigt
  useEffect(() => {
    if (!follow) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = { x: 0, y: 0 };
    let cur = { x: 0, y: 0 };
    let frame = 0;
    let lastMove = Date.now();

    const aim = (px: number, py: number) => {
      const r = root.current?.getBoundingClientRect();
      if (!r) return;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.55;
      const dx = px - cx;
      const dy = py - cy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160); // plus le pointeur est loin, plus les yeux vont au bord
      target = { x: (dx / d) * 7 * k, y: (dy / d) * 6 * k };
      lastMove = Date.now();
    };
    const onPointer = (e: PointerEvent) => aim(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => e.touches[0] && aim(e.touches[0].clientX, e.touches[0].clientY);

    // Sans mouvement depuis un moment : petit coup d'œil au hasard
    const wander = setInterval(() => {
      if (Date.now() - lastMove > 4000) target = { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.3) * 6 };
    }, 2500);

    const tick = () => {
      cur.x += (target.x - cur.x) * (reduce ? 1 : 0.18);
      cur.y += (target.y - cur.y) * (reduce ? 1 : 0.18);
      eyes.current?.setAttribute("transform", `translate(${cur.x.toFixed(2)} ${cur.y.toFixed(2)})`);
      face.current?.setAttribute("transform", `translate(${(cur.x * 0.45).toFixed(2)} ${(cur.y * 0.35).toFixed(2)})`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(wander);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchstart", onTouch);
    };
  }, [follow]);

  const closed = blink && (mood === "idle" || mood === "talk" || mood === "surprise" || mood === "oops");
  const g = (n: string) => `m${id}${n}`;
  if (astral) {
    samurai = false;
    santa = false;
  }
  if (santa || samurai || astral) {
    robot = false;
    old = false;
  }
  if (samurai) santa = false;
  if (robot) old = false;
  if (old || robot || santa || samurai || astral) {
    hero = false;
    evil = false;
    buff = false;
    dragon = false;
  }
  const C = astral ? ASTRAL : robot ? ROBOT : old ? OLD : evil ? EVIL : BLUE;
  if (evil) hero = false;
  if (buff) {
    hero = false;
    evil = false;
  }
  if (dragon) {
    hero = false;
    evil = false;
    buff = false;
  }
  const limb = `url(#${g("l")})`;
  const P = POSES[pose];

  return (
    <svg ref={root} className={`mascot-svg mood-${mood}${hero ? " hero" : ""}${evil ? " evil" : ""}${buff ? " buff" : ""}${lift ? " lift" : ""}${dragon ? ` dragon pose-${pose}` : ""}${old ? " old" : ""}${robot ? " robot" : ""}${santa ? " santa" : ""}${samurai ? " samurai" : ""}${astral ? " astral" : ""}`} viewBox="0 0 200 220" width={size} height={size * 1.1} aria-hidden="true">
      <defs>
        <radialGradient id={g("b")} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor={C.b0} />
          <stop offset="0.45" stopColor={C.b1} />
          <stop offset="1" stopColor={C.b2} />
        </radialGradient>
        <radialGradient id={g("l")} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor={C.l0} />
          <stop offset="1" stopColor={C.l1} />
        </radialGradient>
        <linearGradient id={g("w")} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#e0f7ff" stopOpacity=".95" />
          <stop offset=".45" stopColor="#67e8f9" stopOpacity=".75" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={g("au")} cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor="#bae6fd" stopOpacity=".9" />
          <stop offset=".55" stopColor="#6366f1" stopOpacity=".35" />
          <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
        </radialGradient>
        <clipPath id={g("c")}>
          <path d="M100 56 C124 52 138 40 138 24 C138 14 146 10 152 16 C160 26 158 50 144 70 C162 88 170 110 170 136 C170 176 140 200 100 200 C60 200 30 176 30 136 C30 92 62 60 100 56 Z" />
        </clipPath>
        <radialGradient id={g("a")} cx="50%" cy="55%" r="50%">
          <stop offset="0.35" stopColor="#fde047" stopOpacity=".9" />
          <stop offset="0.7" stopColor="#f97316" stopOpacity=".55" />
          <stop offset="1" stopColor="#dc2626" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="m-all">
        {hero && (
          <g className="m-cape">
            <path d="M58 120 C40 150 30 186 22 214 C52 204 76 212 100 204 C124 212 148 204 178 214 C170 186 160 150 142 120 Z" fill="#7c3aed" />
            <path d="M58 120 C46 150 40 180 36 206 C52 200 64 204 76 200 Z" fill="#6d28d9" opacity=".6" />
          </g>
        )}
        {dragon && (
          // Aura de flammes orange et or
          <g className="m-aura">
            <ellipse cx="100" cy="128" rx="118" ry="112" fill={`url(#${g("a")})`} />
            <path className="m-flame" d="M30 200 C10 150 30 120 20 80 C44 110 46 60 70 30 C70 70 96 60 100 10 C110 58 128 50 136 18 C140 60 168 70 178 40 C176 90 196 120 172 200 Z" fill="#fb923c" opacity=".35" />
          </g>
        )}
        {!dragon && (
          <>
        <g className="m-foot m-foot-l"><ellipse cx="80" cy="200" rx="15" ry="11" fill={`url(#${g("l")})`} /></g>
        <g className="m-foot m-foot-r"><ellipse cx="120" cy="200" rx="15" ry="11" fill={`url(#${g("l")})`} /></g>
        {buff ? (
          lift ? (
            // Bras levés : la goutte soulève un poids au-dessus de sa tête
            <g className="m-lift-arms">
              <path d="M58 132 C44 112 40 84 48 52" fill="none" stroke={limb} strokeWidth="24" strokeLinecap="round" />
              <path d="M142 132 C156 112 160 84 152 52" fill="none" stroke={limb} strokeWidth="24" strokeLinecap="round" />
              <ellipse cx="44" cy="96" rx="15" ry="12" fill={limb} />
              <ellipse cx="156" cy="96" rx="15" ry="12" fill={limb} />
              <circle cx="50" cy="44" r="14" fill={limb} />
              <circle cx="150" cy="44" r="14" fill={limb} />
              <ellipse cx="40" cy="92" rx="4" ry="6" fill="#fff" opacity=".6" />
              <ellipse cx="152" cy="92" rx="4" ry="6" fill="#fff" opacity=".6" />
            </g>
          ) : (
            // Pose de bodybuilder : les deux biceps contractés
            <g>
              <g className="m-arm m-flex-l">
                <path d="M40 140 C20 142 8 132 10 112 C12 98 16 90 22 84" fill="none" stroke={limb} strokeWidth="22" strokeLinecap="round" />
                <ellipse className="m-bicep" cx="24" cy="122" rx="16" ry="13" fill={limb} />
                <circle cx="24" cy="80" r="13" fill={limb} />
                <ellipse cx="19" cy="117" rx="4" ry="6" fill="#fff" opacity=".65" />
              </g>
              <g className="m-arm m-flex-r">
                <path d="M160 140 C180 142 192 132 190 112 C188 98 184 90 178 84" fill="none" stroke={limb} strokeWidth="22" strokeLinecap="round" />
                <ellipse className="m-bicep" cx="176" cy="122" rx="16" ry="13" fill={limb} />
                <circle cx="176" cy="80" r="13" fill={limb} />
                <ellipse cx="181" cy="117" rx="4" ry="6" fill="#fff" opacity=".65" />
              </g>
            </g>
          )
        ) : (
          <>
          <g className="m-arm m-arm-l">
          <ellipse cx="34" cy="150" rx="13" ry="21" transform="rotate(30 34 150)" fill={`url(#${g("l")})`} />
          <ellipse cx="29" cy="141" rx="3" ry="6" transform="rotate(30 29 141)" fill="#fff" opacity=".7" />
        </g>
          <g className="m-arm m-arm-r">
          <ellipse cx="166" cy="150" rx="13" ry="21" transform="rotate(-30 166 150)" fill={`url(#${g("l")})`} />
          <ellipse cx="169" cy="141" rx="3" ry="6" transform="rotate(-30 169 141)" fill="#fff" opacity=".7" />
        </g>

          </>
        )}
          </>
        )}
        {evil && (
          <g className="m-horns">
            <path d="M66 84 C58 66 56 50 62 36 C70 50 80 62 88 70 Z" fill="#3b0764" stroke="#a855f7" strokeWidth="3" strokeLinejoin="round" />
            <path d="M112 66 C118 52 126 42 138 38 C136 52 134 64 128 76 Z" fill="#3b0764" stroke="#a855f7" strokeWidth="3" strokeLinejoin="round" />
          </g>
        )}
        {astral && (
          // Aura de flammes, ailes en lames de lumière et éclairs (derrière le corps)
          <g className="m-astral-back">
            <ellipse className="m-astral-aura" cx="100" cy="130" rx="130" ry="125" fill={`url(#${g("au")})`} />
            <path className="m-flame" d="M100 -6 C114 22 126 14 132 -16 C144 20 168 30 176 58 C196 78 200 120 192 150 C200 186 176 222 100 230 C24 222 0 186 8 150 C0 120 4 78 24 58 C32 30 56 20 68 -16 C74 14 86 22 100 -6 Z" fill="#7dd3fc" opacity=".32" />
            <path className="m-flame f2" d="M100 10 C112 34 122 26 128 4 C138 34 158 44 164 66 C182 86 184 122 178 150 C184 180 164 210 100 216 C36 210 16 180 22 150 C16 122 18 86 36 66 C42 44 62 34 72 4 C78 26 88 34 100 10 Z" fill="#e0f2fe" opacity=".35" />
            {[-1, 1].map((side) => (
              <g key={side} transform={side === 1 ? "translate(200 0) scale(-1 1)" : undefined}>
                <g className="m-wing">
                  {[
                    [56, 104, -46, 34, 16],
                    [52, 120, -70, 84, 18],
                    [52, 138, -72, 136, 16],
                    [56, 154, -50, 190, 14],
                  ].map(([rx, ry, tx, ty, w], i) => (
                    <path
                      key={i}
                      d={`M${rx} ${ry} Q${(rx + tx) / 2} ${(ry + ty) / 2 - w} ${tx} ${ty} Q${(rx + tx) / 2 + w * 0.4} ${(ry + ty) / 2 + w * 0.6} ${rx} ${ry + w}`}
                      fill={`url(#${g("w")})`}
                      stroke="#e0f7ff"
                      strokeWidth="1.6"
                      strokeOpacity=".85"
                    />
                  ))}
                </g>
              </g>
            ))}
            <g className="m-sparks" fill="none" stroke="#e0f7ff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
              <path d="M10 70 l10 8 l-6 6 l12 10" />
              <path d="M188 190 l-10 -6 l6 -8 l-12 -8" style={{ animationDelay: ".35s" }} />
              <path d="M178 40 l-6 12 l8 2 l-6 14" style={{ animationDelay: ".7s" }} />
            </g>
          </g>
        )}
        {robot && (
          // Antenne avec lumière qui clignote
          <g className="m-antenna">
            <path d="M100 58 L100 26" stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
            <circle className="m-antenna-led" cx="100" cy="22" r="8" fill="#ff2bd6" />
          </g>
        )}
        <g transform={dragon && pose === "highkick" ? "rotate(-12 100 200)" : dragon && pose === "kick" ? "rotate(-5 100 200)" : undefined}>
        <g className="m-body">
          <path
            fill={`url(#${g("b")})`}
            d="M100 56 C124 52 138 40 138 24 C138 14 146 10 152 16 C160 26 158 50 144 70 C162 88 170 110 170 136 C170 176 140 200 100 200 C60 200 30 176 30 136 C30 92 62 60 100 56 Z"
          />
          <ellipse cx="149" cy="22" rx="4" ry="7" transform="rotate(20 149 22)" fill="#fff" opacity={evil ? 0.5 : 0.85} />
          <ellipse cx="150" cy="96" rx="12" ry="6" transform="rotate(30 150 96)" fill="#fff" opacity={evil ? 0.35 : 0.7} />
          <ellipse cx="56" cy="108" rx="4" ry="12" transform="rotate(20 56 108)" fill="#fff" opacity={evil ? 0.25 : 0.45} />

          {dragon && (
            // Veste de kung-fu noire à boutons dorés, ceinture rouge
            <g clipPath={`url(#${g("c")})`}>
              <path d="M20 150 C60 138 140 138 180 150 L180 230 L20 230 Z" fill="#111827" />
              <path d="M100 142 L100 200" stroke="#facc15" strokeWidth="3" />
              <path d="M90 154 h20 M90 166 h20 M90 178 h20" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="90" cy="154" r="3" fill="#facc15" /><circle cx="90" cy="166" r="3" fill="#facc15" /><circle cx="90" cy="178" r="3" fill="#facc15" />
              <path d="M20 150 C60 138 140 138 180 150" fill="none" stroke="#facc15" strokeWidth="3" />
              <path d="M20 186 C60 178 140 178 180 186 L180 196 C140 188 60 188 20 196 Z" fill="#dc2626" />
            </g>
          )}
          {astral && (
            // Ciel étoilé et nébuleuse à l'intérieur du corps, marques lumineuses
            <g clipPath={`url(#${g("c")})`} className="m-astral-body">
              <ellipse cx="130" cy="180" rx="50" ry="24" fill="#a78bfa" opacity=".45" />
              <ellipse cx="66" cy="190" rx="40" ry="16" fill="#22d3ee" opacity=".3" />
              {[[60, 90], [140, 100], [48, 176], [150, 186], [118, 72], [82, 196], [168, 150], [36, 140], [126, 200], [104, 186]].map(([x, y], i) => (
                <circle key={i} className="m-twinkle" cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} fill="#fff" style={{ animationDelay: `${i * 0.23}s` }} />
              ))}
              <path d="M48 160 l16 -5 M48 170 l14 -2 M152 160 l-16 -5 M152 170 l-14 -2" stroke="#67e8f9" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M100 82 l9 12 l-9 12 l-9 -12 Z" fill="#fde68a" stroke="#fff" strokeWidth="1.5" className="m-gem" />
            </g>
          )}
          {samurai && (
            // Armure de plaques laquées rouges lacées de noir et d'or
            <g clipPath={`url(#${g("c")})`}>
              <rect x="20" y="168" width="160" height="40" fill="#b91c1c" />
              <path d="M20 178 H180 M20 188 H180 M20 198 H180" stroke="#111827" strokeWidth="2.5" />
              {[40, 64, 88, 112, 136, 160].map((x) => <path key={x} d={`M${x} 168 v40`} stroke="#facc15" strokeWidth="1.6" strokeDasharray="3 4" />)}
              <path d="M20 168 H180" stroke="#111827" strokeWidth="4" />
            </g>
          )}
          {santa && (
            // Ceinture noire à boucle dorée et boutons blancs
            <g clipPath={`url(#${g("c")})`}>
              <rect x="20" y="182" width="160" height="12" fill="#1f2937" />
              <rect x="130" y="179" width="20" height="18" rx="3" fill="none" stroke="#facc15" strokeWidth="4" />
              <rect x="24" y="196" width="152" height="10" fill="#fff" opacity=".95" />
            </g>
          )}
          {robot && (
            // Plaques de métal, rivets et panneau lumineux sur le ventre
            <g clipPath={`url(#${g("c")})`}>
              <path d="M20 168 C60 160 140 160 180 168" fill="none" stroke="#475569" strokeWidth="2.5" />
              <path d="M40 96 C70 88 130 88 160 96" fill="none" stroke="#475569" strokeWidth="2" opacity=".7" />
              <rect x="84" y="172" width="32" height="16" rx="4" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
              <rect className="m-panel-led" x="89" y="177" width="7" height="6" rx="1" fill="#22d3ee" />
              <rect className="m-panel-led m2" x="104" y="177" width="7" height="6" rx="1" fill="#ff2bd6" />
              {[[48, 150], [152, 150], [62, 178], [138, 178]].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              ))}
            </g>
          )}
          {buff && (
            // Bandeau de sport et petite goutte d'effort
            <g className="m-band">
              <path d="M46 102 C70 90 130 90 156 100 L158 114 C130 104 70 104 44 116 Z" fill="#ef4444" />
              <path d="M46 106 C70 96 130 96 156 104" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".8" />
              <path d="M46 108 l-18 -8 l4 14 Z M46 110 l-14 12 l14 -2 Z" fill="#dc2626" />
              <path className="m-sweat" d="M160 124 C156 132 156 138 160 140 C164 138 164 132 160 124 Z" fill="#bfefff" stroke="#fff" strokeWidth="1.5" />
            </g>
          )}
          <g ref={face}>
            {hero && (
              <path d="M56 116 C70 108 90 110 100 116 C110 110 130 108 144 116 C146 128 140 142 124 144 C112 145 104 138 100 132 C96 138 88 145 76 144 C60 142 54 128 56 116 Z" fill="#6d28d9" />
            )}
            {hero && <path d="M100 168 l4.4 8.9 9.8 1.4 -7.1 6.9 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.1 -6.9 9.8 -1.4 Z" fill="#facc15" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />}
            <ellipse className="m-cheek" cx="62" cy="150" rx="14" ry="10" fill={C.cheek} opacity=".55" />
            <ellipse className="m-cheek" cx="138" cy="150" rx="14" ry="10" fill={C.cheek} opacity=".55" />
            {santa && (
              // Grande barbe blanche bouclée et moustache
              <g className="m-beard">
                <path d="M58 146 C54 170 70 196 100 200 C130 196 146 170 142 146 C132 160 116 168 100 168 C84 168 68 160 58 146 Z" fill="#fff" stroke="#e5e7eb" strokeWidth="2" />
                <path d="M70 176 q6 6 12 0 M90 186 q6 6 12 0 M110 180 q6 6 12 0" fill="none" stroke="#e5e7eb" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M78 156 C86 146 96 148 100 154 C104 148 114 146 122 156 C114 162 106 160 100 158 C94 160 86 162 78 156 Z" fill="#fff" stroke="#d1d5db" strokeWidth="1.5" />
              </g>
            )}
            {old && (
              // Grosse moustache blanche
              <path d="M78 158 C86 148 96 150 100 156 C104 150 114 148 122 158 C114 164 106 162 100 160 C94 162 86 164 78 158 Z" fill="#f9fafb" stroke="#9ca3af" strokeWidth="1.5" />
            )}
            <g className="m-mouth">
              {robot ? (
                // Bouche : barre de LED (égaliseur quand elle parle)
                <g className={mood === "talk" ? "m-eq talking" : "m-eq"} fill="#22d3ee">
                  {[0, 1, 2, 3, 4].map((k) => (
                    <rect key={k} className="m-eq-bar" x={84 + k * 7} y="156" width="5" height="8" rx="1.5" style={{ animationDelay: `${k * 0.07}s` }} />
                  ))}
                </g>
              ) : evil && mood !== "talk" && mood !== "sleep" && mood !== "surprise" ? (
                // Sourire en coin avec deux petits crocs
                <g>
                  <path d="M80 150 Q100 172 122 148 Q102 160 80 150 Z" fill={C.mouth} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M90 156 l3 7 l3 -6 Z M106 156 l3 6 l3 -7 Z" fill="#fff" />
                </g>
              ) : mood === "talk" ? (
                <ellipse className="m-talk" cx="100" cy="158" rx="8" ry="6" fill={C.mouth} stroke="#fff" strokeWidth="3" />
              ) : mood === "surprise" ? (
                <ellipse cx="100" cy="160" rx="6" ry="8" fill={C.mouth} stroke="#fff" strokeWidth="3" />
              ) : mood === "sleep" ? (
                <ellipse cx="100" cy="160" rx="4" ry="3" fill={C.mouth} stroke="#fff" strokeWidth="2" />
              ) : mood === "think" ? (
                <path d="M92 160 Q100 156 108 160" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              ) : mood === "oops" ? (
                <path d="M90 162 Q100 154 110 162" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              ) : mood === "happy" ? (
                <path d="M86 152 Q100 172 114 152 Z" fill={C.mouth} stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
              ) : (
                <path d="M90 156 Q100 165 110 156" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              )}
            </g>
          </g>

          {old && (
            // Lunettes rondes et sourcils broussailleux
            <g className="m-specs">
              <path d="M64 108 C70 100 84 100 92 106 M108 106 C116 100 130 100 136 108" fill="none" stroke="#f9fafb" strokeWidth="6" strokeLinecap="round" />
              <circle cx="80" cy="128" r="17" fill="none" stroke="#1f2937" strokeWidth="3.5" />
              <circle cx="120" cy="128" r="17" fill="none" stroke="#1f2937" strokeWidth="3.5" />
              <path d="M97 128 Q100 124 103 128 M63 126 L48 120 M137 126 L152 120" fill="none" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
          {(buff || dragon) && mood !== "sleep" && mood !== "happy" && (
            // Sourcils déterminés
            <path d="M66 112 L90 118 M134 112 L110 118" stroke="#0b4fae" strokeWidth="5" strokeLinecap="round" />
          )}
          {evil && mood !== "sleep" && (
            // Sourcils froncés : regard de méchant
            <path className="m-brows" d="M62 106 L92 118 M138 106 L108 118" stroke="#1a0012" strokeWidth="7" strokeLinecap="round" />
          )}
          {robot && (
            // Visière noire en verre
            <rect x="54" y="106" width="92" height="44" rx="20" fill="#0b1020" stroke="#22d3ee" strokeWidth="3" />
          )}
          <g ref={eyes}>
            {robot ? (
              // Yeux LED : deux traits lumineux (fermés quand la goutte cligne)
              <g className="m-led-eyes">
                {mood === "happy" ? (
                  <g fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round">
                    <path d="M70 132 Q80 120 90 132" />
                    <path d="M110 132 Q120 120 130 132" />
                  </g>
                ) : (
                  <g fill="#22d3ee">
                    <rect x="70" y={closed ? 127 : 118} width="20" height={closed ? 3 : 20} rx="4" />
                    <rect x="110" y={closed ? 127 : 118} width="20" height={closed ? 3 : 20} rx="4" />
                  </g>
                )}
              </g>
            ) : mood === "happy" ? (
              <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
                <path d="M70 130 Q80 116 90 130" />
                <path d="M110 130 Q120 116 130 130" />
              </g>
            ) : mood === "sleep" ? (
              <g fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round">
                <path d="M70 128 Q80 134 90 128" />
                <path d="M110 128 Q120 134 130 128" />
              </g>
            ) : (
              <g className={closed ? "m-eyes blink" : "m-eyes"}>
                <ellipse className="m-eye" cx="80" cy="128" rx={mood === "surprise" ? 13 : 11} ry={mood === "surprise" ? 17 : evil ? 12 : 15} fill={evil ? "#1a0012" : "#fff"} stroke={C.eyeLine} strokeWidth={evil ? 3 : 2} />
                <ellipse className="m-eye" cx="120" cy="128" rx={mood === "surprise" ? 13 : 11} ry={mood === "surprise" ? 17 : evil ? 12 : 15} fill={evil ? "#1a0012" : "#fff"} stroke={C.eyeLine} strokeWidth={evil ? 3 : 2} />
                {evil && <circle cx="80" cy="130" r="4.5" fill="#ff2d55" className="m-evil-pupil" />}
                {evil && <circle cx="120" cy="130" r="4.5" fill="#ff2d55" className="m-evil-pupil" />}
                <circle cx="84" cy="121" r="3" fill={C.shine} />
                <circle cx="124" cy="121" r="3" fill={C.shine} />
                {mood === "think" && !evil && <path d="M70 108 L90 108 M110 104 Q120 96 132 102" fill="none" stroke="#0b4fae" strokeWidth="4" strokeLinecap="round" opacity=".7" />}
                {mood === "oops" && !evil && <path d="M68 110 L90 106 M110 106 L132 110" stroke="#0b4fae" strokeWidth="4" strokeLinecap="round" opacity=".7" />}
              </g>
            )}
          </g>
        </g>
        </g>

        {dragon && (
          // Bras et jambes du combattant (dessinés devant le corps)
          <g className="m-fighter" transform={pose === "highkick" ? "rotate(-12 100 200)" : pose === "kick" ? "rotate(-5 100 200)" : undefined}>
            {(["l", "r"] as const).map((side) => {
              const [hx, hy] = HIP[side];
              const [fx, fy] = side === "l" ? P.ll : P.rl;
              return (
                <g key={`leg-${side}`}>
                  <path d={`M${hx} ${hy} L${fx} ${fy}`} stroke="#1f2937" strokeWidth="19" strokeLinecap="round" />
                  <ellipse cx={fx} cy={fy} rx="12" ry="8" fill="#0b0b0f" transform={`rotate(${(Math.atan2(fy - hy, fx - hx) * 180) / Math.PI - 90} ${fx} ${fy})`} />
                </g>
              );
            })}
            {(["l", "r"] as const).map((side) => {
              const [sx, sy] = SHOULDER[side];
              const [fx, fy] = side === "l" ? P.la : P.ra;
              return (
                <g key={`arm-${side}`}>
                  <path d={`M${sx} ${sy} L${fx} ${fy}`} stroke="#111827" strokeWidth="17" strokeLinecap="round" />
                  <circle cx={fx} cy={fy} r="12" fill={limb} stroke="#fff" strokeWidth="1.5" />
                </g>
              );
            })}
            {(pose === "punchL" || pose === "punchR" || pose === "kick") && (
              <g className="m-whoosh" stroke="#fff7ed" strokeWidth="4" strokeLinecap="round" opacity=".9">
                {pose === "punchL" && <path d="M-58 124 h-22 M-54 140 h-30 M-58 156 h-22" />}
                {pose === "punchR" && <path d="M260 122 h22 M256 138 h30 M260 154 h22" />}
                {pose === "kick" && <path d="M266 152 h22 M262 168 h30 M266 184 h22" />}
              </g>
            )}
          </g>
        )}

        {astral && (
          <g className="m-astral-front">
            {/* Auréole dorée au-dessus de la tête */}
            <ellipse className="m-halo" cx="112" cy="-4" rx="44" ry="10" fill="none" stroke="#fde68a" strokeWidth="5" transform="rotate(-8 112 -4)" />
            {/* Étoiles en orbite */}
            <g className="m-orbit">
              {[0, 120, 240].map((a) => (
                <path key={a} transform={`rotate(${a} 100 130) translate(100 20)`} d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5 Z" fill="#fff" />
              ))}
            </g>
          </g>
        )}
        {samurai && (
          <g className="m-samurai">
            {/* Épaulières (sode) */}
            <g>
              <path d="M10 128 L44 120 L50 160 L16 168 Z" fill="#b91c1c" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M12 140 L46 132 M14 152 L48 144" stroke="#111827" strokeWidth="2" />
              <path d="M190 128 L156 120 L150 160 L184 168 Z" fill="#b91c1c" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M188 140 L154 132 M186 152 L152 144" stroke="#111827" strokeWidth="2" />
            </g>
            {/* Sabre (katana) tenu dans la main droite, lame levée */}
            <g className="m-katana">
              <path d="M176 128 L198 22" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
              <path d="M176 128 L198 22" stroke="#e2e8f0" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M179 126 L199 30" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              <ellipse cx="174" cy="136" rx="11" ry="4.5" fill="#facc15" stroke="#a16207" strokeWidth="1.5" transform="rotate(-12 174 136)" />
              <path d="M172 140 L164 176" stroke="#111827" strokeWidth="8" strokeLinecap="round" />
              <path d="M171 146 l-4 4 M169 154 l-4 4 M167 162 l-4 4" stroke="#fff" strokeWidth="1.5" />
              <ellipse cx="166" cy="162" rx="12" ry="10" fill={`url(#${g("l")})`} />
            </g>
            {/* Casque (kabuto) avec cornes dorées */}
            <g className="m-kabuto">
              <path d="M30 98 L170 98 L184 118 L16 118 Z" fill="#b91c1c" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M24 108 H176" stroke="#111827" strokeWidth="2" />
              <path d="M38 100 C32 42 70 4 112 2 C160 0 186 36 170 100 Z" fill="#1f2937" stroke="#111827" strokeWidth="2" />
              <path d="M60 64 C80 50 122 46 150 60" stroke="#475569" strokeWidth="3" fill="none" opacity=".7" />
              <path d="M44 92 H160" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
              <path d="M100 74 C86 62 70 40 66 10 C80 30 92 44 100 56 C108 44 120 30 134 10 C130 40 114 62 100 74 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="100" cy="80" r="7" fill="#b91c1c" stroke="#facc15" strokeWidth="2.5" />
            </g>
          </g>
        )}
        {brush && (
          // Pinceau tenu dans la main droite, pointe vers le bas à droite
          <g className="m-brush">
            <path d="M146 118 L176 172" stroke="#a16207" strokeWidth="9" strokeLinecap="round" />
            <path d="M148 121 L170 161" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
            <path d="M174 168 L184 186" stroke="#94a3b8" strokeWidth="12" strokeLinecap="butt" />
            <path d="M178 182 C172 192 184 204 194 206 C196 196 192 184 188 178 Z" fill={brush} stroke="#1f2937" strokeWidth="1.5" strokeLinejoin="round" />
            <ellipse cx="166" cy="160" rx="13" ry="11" fill={`url(#${g("l")})`} />
          </g>
        )}
        {santa && (
          // Bonnet de Père Noël (cache la pointe de la goutte) avec pompon
          <g className="m-hat">
            <path d="M58 86 C60 50 96 18 140 12 C166 10 184 30 180 60 C172 44 160 40 150 46 C150 60 148 72 146 86 Z" fill="#e11d2e" stroke="#8f0b17" strokeWidth="2" strokeLinejoin="round" />
            <path d="M96 40 C112 28 132 22 150 24" fill="none" stroke="#ff8a8a" strokeWidth="4" strokeLinecap="round" opacity=".6" />
            <rect x="50" y="76" width="104" height="22" rx="11" fill="#fff" stroke="#e5e7eb" strokeWidth="2" />
            <circle className="m-pompom" cx="180" cy="64" r="12" fill="#fff" stroke="#e5e7eb" strokeWidth="2" />
          </g>
        )}
        {old && (
          // Canne en bois tenue dans la main droite
          <g className="m-cane">
            <path d="M178 218 L170 150 C168 134 152 130 148 140" fill="none" stroke="#5b4636" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="170" cy="152" rx="12" ry="10" fill={limb} />
          </g>
        )}
        {mood === "sleep" && (
          <g className="m-zzz" fill="#3d9cff" fontFamily="var(--font-nunito), sans-serif" fontWeight="800">
            <text x="150" y="70" fontSize="18">z</text>
            <text x="164" y="52" fontSize="22">z</text>
            <text x="180" y="32" fontSize="26">Z</text>
          </g>
        )}
        {mood === "think" && (
          <g className="m-dots" fill="#3d9cff">
            <circle cx="160" cy="60" r="5" />
            <circle cx="174" cy="46" r="6" />
            <circle cx="188" cy="30" r="7" />
          </g>
        )}
      </g>
    </svg>
  );
}
