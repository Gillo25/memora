"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Mascotte de Memora, dessinée en SVG pour animer chaque partie.
 * Ses yeux suivent la souris (ou le doigt sur téléphone), elle cligne des yeux,
 * et change d'expression selon son état.
 */
export type MascotMood = "idle" | "happy" | "talk" | "think" | "sleep" | "surprise" | "oops";

export default function Mascot({ mood = "idle", size = 96, follow = true, hero = false }: { mood?: MascotMood; size?: number; follow?: boolean; hero?: boolean }) {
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

  return (
    <svg ref={root} className={`mascot-svg mood-${mood}${hero ? " hero" : ""}`} viewBox="0 0 200 220" width={size} height={size * 1.1} aria-hidden="true">
      <defs>
        <radialGradient id={g("b")} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#8be6ff" />
          <stop offset="0.45" stopColor="#2fb4ff" />
          <stop offset="1" stopColor="#0a6cf0" />
        </radialGradient>
        <radialGradient id={g("l")} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#9eeaff" />
          <stop offset="1" stopColor="#1c95f5" />
        </radialGradient>
      </defs>

      <g className="m-all">
        {hero && (
          <g className="m-cape">
            <path d="M58 120 C40 150 30 186 22 214 C52 204 76 212 100 204 C124 212 148 204 178 214 C170 186 160 150 142 120 Z" fill="#7c3aed" />
            <path d="M58 120 C46 150 40 180 36 206 C52 200 64 204 76 200 Z" fill="#6d28d9" opacity=".6" />
          </g>
        )}
        <g className="m-foot m-foot-l"><ellipse cx="80" cy="200" rx="15" ry="11" fill={`url(#${g("l")})`} /></g>
        <g className="m-foot m-foot-r"><ellipse cx="120" cy="200" rx="15" ry="11" fill={`url(#${g("l")})`} /></g>
        <g className="m-arm m-arm-l">
          <ellipse cx="34" cy="150" rx="13" ry="21" transform="rotate(30 34 150)" fill={`url(#${g("l")})`} />
          <ellipse cx="29" cy="141" rx="3" ry="6" transform="rotate(30 29 141)" fill="#fff" opacity=".7" />
        </g>
        <g className="m-arm m-arm-r">
          <ellipse cx="166" cy="150" rx="13" ry="21" transform="rotate(-30 166 150)" fill={`url(#${g("l")})`} />
          <ellipse cx="169" cy="141" rx="3" ry="6" transform="rotate(-30 169 141)" fill="#fff" opacity=".7" />
        </g>

        <g className="m-body">
          <path
            fill={`url(#${g("b")})`}
            d="M100 56 C124 52 138 40 138 24 C138 14 146 10 152 16 C160 26 158 50 144 70 C162 88 170 110 170 136 C170 176 140 200 100 200 C60 200 30 176 30 136 C30 92 62 60 100 56 Z"
          />
          <ellipse cx="149" cy="22" rx="4" ry="7" transform="rotate(20 149 22)" fill="#fff" opacity=".85" />
          <ellipse cx="150" cy="96" rx="12" ry="6" transform="rotate(30 150 96)" fill="#fff" opacity=".7" />
          <ellipse cx="56" cy="108" rx="4" ry="12" transform="rotate(20 56 108)" fill="#fff" opacity=".45" />

          <g ref={face}>
            {hero && (
              <path d="M56 116 C70 108 90 110 100 116 C110 110 130 108 144 116 C146 128 140 142 124 144 C112 145 104 138 100 132 C96 138 88 145 76 144 C60 142 54 128 56 116 Z" fill="#6d28d9" />
            )}
            {hero && <path d="M100 168 l4.4 8.9 9.8 1.4 -7.1 6.9 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.1 -6.9 9.8 -1.4 Z" fill="#facc15" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />}
            <ellipse className="m-cheek" cx="62" cy="150" rx="14" ry="10" fill="#7fd6ff" opacity=".55" />
            <ellipse className="m-cheek" cx="138" cy="150" rx="14" ry="10" fill="#7fd6ff" opacity=".55" />
            <g className="m-mouth">
              {mood === "talk" ? (
                <ellipse className="m-talk" cx="100" cy="158" rx="8" ry="6" fill="#0b4fae" stroke="#fff" strokeWidth="3" />
              ) : mood === "surprise" ? (
                <ellipse cx="100" cy="160" rx="6" ry="8" fill="#0b4fae" stroke="#fff" strokeWidth="3" />
              ) : mood === "sleep" ? (
                <ellipse cx="100" cy="160" rx="4" ry="3" fill="#0b4fae" stroke="#fff" strokeWidth="2" />
              ) : mood === "think" ? (
                <path d="M92 160 Q100 156 108 160" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              ) : mood === "oops" ? (
                <path d="M90 162 Q100 154 110 162" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              ) : mood === "happy" ? (
                <path d="M86 152 Q100 172 114 152 Z" fill="#0b4fae" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
              ) : (
                <path d="M90 156 Q100 165 110 156" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              )}
            </g>
          </g>

          <g ref={eyes}>
            {mood === "happy" ? (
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
                <ellipse className="m-eye" cx="80" cy="128" rx={mood === "surprise" ? 13 : 11} ry={mood === "surprise" ? 17 : 15} fill="#fff" stroke="#3d9cff" strokeWidth="2" />
                <ellipse className="m-eye" cx="120" cy="128" rx={mood === "surprise" ? 13 : 11} ry={mood === "surprise" ? 17 : 15} fill="#fff" stroke="#3d9cff" strokeWidth="2" />
                <circle cx="84" cy="121" r="3" fill="#cfeeff" />
                <circle cx="124" cy="121" r="3" fill="#cfeeff" />
                {mood === "think" && <path d="M70 108 L90 108 M110 104 Q120 96 132 102" fill="none" stroke="#0b4fae" strokeWidth="4" strokeLinecap="round" opacity=".7" />}
                {mood === "oops" && <path d="M68 110 L90 106 M110 106 L132 110" stroke="#0b4fae" strokeWidth="4" strokeLinecap="round" opacity=".7" />}
              </g>
            )}
          </g>
        </g>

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
