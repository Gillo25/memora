"use client";

import { useEffect, useRef, useState } from "react";
import Mascot, { type DragonPose, type MascotMood } from "./Mascot";

/**
 * Easter egg « ultime » : séquence de film plein écran.
 * La goutte passe par toutes ses formes (avec impact frames, plans de caméra, transitions),
 * charge son énergie, explose et se révèle sous sa forme finale : la Goutte Astrale.
 * Échap ou un clic passe directement à la fin.
 */

type Form = {
  mood?: MascotMood;
  hero?: boolean;
  evil?: boolean;
  buff?: boolean;
  lift?: boolean;
  dragon?: boolean;
  pose?: DragonPose;
  old?: boolean;
  robot?: boolean;
  santa?: boolean;
  samurai?: boolean;
  astral?: boolean;
  sil?: boolean; // silhouette (impact frame dans la charge)
};

type Shot = {
  id: string;
  label?: string;
  kicker?: string;
  cam: string;
  dur: number;
  enter: "none" | "flash" | "impact" | "glitch" | "iris" | "burst" | "slash";
  frames: [number, Form][];
};

const FORMS: Form[] = [{ hero: true }, { evil: true }, { buff: true }, { dragon: true, pose: "guard" }, { old: true }, { robot: true }, { santa: true }, { samurai: true }];

const SHOTS: Shot[] = [
  { id: "intro", label: "ULTIME", kicker: "Mode secret", cam: "cam-push", dur: 1500, enter: "none", frames: [[0, { mood: "idle" }], [1000, { mood: "surprise" }]] },
  { id: "hero", label: "SUPER", kicker: "Forme 1", cam: "cam-low", dur: 1050, enter: "flash", frames: [[0, { hero: true, mood: "happy" }]] },
  { id: "evil", label: "MALÉFIQUE", kicker: "Forme 2", cam: "cam-dutch", dur: 1050, enter: "impact", frames: [[0, { evil: true, mood: "idle" }], [520, { evil: true, mood: "happy" }]] },
  { id: "buff", label: "MUSCLES", kicker: "Forme 3", cam: "cam-punch", dur: 1050, enter: "impact", frames: [[0, { buff: true, mood: "talk" }], [420, { buff: true, mood: "happy" }]] },
  {
    id: "dragon",
    label: "DRAGON",
    kicker: "Forme 4",
    cam: "cam-shake",
    dur: 1250,
    enter: "impact",
    frames: [[0, { dragon: true, pose: "punchL", mood: "talk" }], [240, { dragon: true, pose: "punchR", mood: "talk" }], [480, { dragon: true, pose: "kick", mood: "talk" }], [720, { dragon: true, pose: "highkick", mood: "talk" }]],
  },
  { id: "retro", label: "RÉTRO", kicker: "Forme 5", cam: "cam-still", dur: 950, enter: "iris", frames: [[0, { old: true, mood: "idle" }]] },
  { id: "futur", label: "FUTUR", kicker: "Forme 6", cam: "cam-pan", dur: 1000, enter: "glitch", frames: [[0, { robot: true, mood: "talk" }]] },
  { id: "noel", label: "NOËL", kicker: "Forme 7", cam: "cam-float", dur: 1000, enter: "burst", frames: [[0, { santa: true, mood: "happy" }]] },
  { id: "japon", label: "SAMOURAÏ", kicker: "Forme 8", cam: "cam-dutch-r", dur: 1150, enter: "slash", frames: [[0, { samurai: true, mood: "idle" }], [620, { samurai: true, mood: "happy" }]] },
  // Charge : toutes les formes défilent en stroboscope, une silhouette sur trois
  { id: "charge", label: "", cam: "cam-charge", dur: 1900, enter: "impact", frames: Array.from({ length: 21 }, (_, k) => [k * 90, { ...FORMS[k % FORMS.length], mood: "talk", sil: k % 3 === 2 }] as [number, Form]) },
  { id: "boom", cam: "cam-boom", dur: 750, enter: "flash", frames: [[0, { astral: true, mood: "surprise" }]] },
  { id: "reveal", label: "GOUTTE ASTRALE", kicker: "Forme ultime", cam: "cam-reveal", dur: 3600, enter: "none", frames: [[0, { astral: true, mood: "idle" }], [1700, { astral: true, mood: "happy" }]] },
];

// Positions pseudo-aléatoires fixes (pas de hasard au rendu)
const rnd = (i: number, n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
const PARTICLES = Array.from({ length: 46 }, (_, i) => ({ a: rnd(i, 1) * 360, d: 45 + rnd(i, 2) * 35, delay: -rnd(i, 3) * 0.7, w: 30 + rnd(i, 4) * 70 }));
const STARS = Array.from({ length: 60 }, (_, i) => ({ x: rnd(i, 5) * 100, y: rnd(i, 6) * 100, s: 1 + rnd(i, 7) * 2.5, delay: -rnd(i, 8) * 3 }));

export default function UltimateShow({ onDone }: { onDone: () => void }) {
  const [shot, setShot] = useState(0);
  const [frame, setFrame] = useState(0);
  const [impact, setImpact] = useState<"" | "white" | "black">("");
  const [out, setOut] = useState(false);
  const skip = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let alive = true;
    let wake: (() => void) | null = null;
    const wait = (ms: number) =>
      new Promise<void>((res) => {
        const t = setTimeout(res, ms);
        wake = () => {
          clearTimeout(t);
          res();
        };
      });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    const finish = () => {
      skip.current = true;
      wake?.();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("memora:ultimate-skip", finish);
    (async () => {
      for (let i = 0; i < SHOTS.length && alive && !skip.current; i++) {
        const s = SHOTS[i];
        setShot(i);
        setFrame(0);
        if (s.enter === "impact") {
          // Impact frame : silhouette noire sur blanc, puis blanche sur noir
          setImpact("white");
          await wait(80);
          setImpact("black");
          await wait(80);
          setImpact("");
        }
        let t = 0;
        for (let k = 1; k < s.frames.length && !skip.current; k++) {
          await wait(s.frames[k][0] - t);
          t = s.frames[k][0];
          setFrame(k);
        }
        if (!skip.current) await wait(s.dur - t);
      }
      if (!alive) return;
      if (skip.current) {
        setImpact("");
        setShot(SHOTS.length - 1);
        setFrame(1);
      }
      setOut(true);
      await new Promise((r) => setTimeout(r, 550));
      if (alive) done.current();
    })();
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("memora:ultimate-skip", finish);
    };
  }, []);

  const s = SHOTS[shot];
  const f = s.frames[Math.min(frame, s.frames.length - 1)][1];
  const { sil, ...form } = f;

  return (
    <div
      className={`ult-stage shot-${s.id}${impact ? ` imp-${impact}` : ""}${out ? " ult-out" : ""}`}
      style={{ ["--dur" as string]: `${s.dur}ms` }}
      onClick={() => window.dispatchEvent(new Event("memora:ultimate-skip"))}
      role="presentation"
      aria-hidden="true"
    >
      <div key={`bg-${s.id}`} className="ult-bg">
        <span className="ult-lines" />
        {s.id === "futur" && <span className="ult-grid" />}
        {s.id === "japon" && <span className="ult-sun" />}
        {s.id === "buff" && <span className="ult-halftone" />}
        {(s.id === "reveal" || s.id === "intro") && (
          <span className="ult-stars">
            {STARS.map((st, i) => (
              <i key={i} style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s, height: st.s, animationDelay: `${st.delay}s` }} />
            ))}
          </span>
        )}
        {s.id === "reveal" && <span className="ult-rays" />}
        {s.id === "reveal" && <span className="ult-nebula" />}
        {s.id === "reveal" && <span className="ult-pillar" />}
        {s.id === "reveal" && (
          <span className="ult-rise">
            {STARS.slice(0, 30).map((st, i) => (
              <i key={i} style={{ left: `${30 + st.x * 0.4}%`, animationDelay: `${st.delay * 0.6}s`, width: st.s + 1, height: st.s + 1 }} />
            ))}
          </span>
        )}
        {s.id === "noel" && (
          <span className="ult-snow">
            {STARS.slice(0, 40).map((st, i) => (
              <i key={i} style={{ ["--a" as string]: `${st.x * 3.6}deg`, ["--d" as string]: `${30 + st.y * 0.4}vmax`, width: st.s * 3, height: st.s * 3 }} />
            ))}
          </span>
        )}
        <span className="ult-vignette" />
      </div>

      {s.id === "charge" && (
        <div className="ult-particles">
          {PARTICLES.map((p, i) => (
            <i key={i} style={{ ["--a" as string]: `${p.a}deg`, ["--d" as string]: `${p.d}vmax`, width: p.w, animationDelay: `${p.delay}s` }} />
          ))}
          <span className="ult-ring" />
          <span className="ult-ring r2" />
        </div>
      )}
      {s.id === "boom" && (
        <>
          <span className="ult-shock" />
          <span className="ult-shock s2" />
          <span className="ult-shock s3" />
        </>
      )}

      <div key={`cam-${s.id}`} className={`ult-cam ${s.cam}`}>
        <div className={`ult-actor${sil ? " sil" : ""}`}>
          <Mascot {...form} lift={form.buff ? frame === 0 : undefined} size={300} follow={false} />
        </div>
      </div>

      <span className="ult-crack" />
      {s.label && !impact && (
        <div key={`label-${s.id}`} className={`ult-label${s.id === "reveal" ? " big" : ""}${s.id === "intro" ? " center" : ""}`}>
          {s.kicker && <small>{s.kicker}</small>}
          <b data-text={s.label}>{s.label}</b>
        </div>
      )}
      <span key={`tr-${shot}`} className={`ult-trans t-${s.enter}`} />
      <i className="ult-bar top" />
      <i className="ult-bar bottom" />
      <span className="ult-grain" />
      <span className="ult-skip">Échap pour passer</span>
    </div>
  );
}
