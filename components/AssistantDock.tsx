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
// Code inversé : → ← → ← ↓ ↓ ↑ ↑ réveille la « Goutte maléfique »
const SECRET_EVIL = ["ArrowRight", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp"];
const BUFF_WORD = "memora"; // taper « memora » (hors d'un champ de texte) réveille la « Goutte musclée »
const BUFF_TIPS = ["Allez, encore une page !", "On ne lâche rien !", "Tes neurones aussi ont besoin d'entraînement !", "Pas de pause avant la fin du chapitre !", "Un devoir par jour, et tu deviens imbattable !"];
const REPS = 5;
const REP_MS = 700;
const EVIL_TIPS = ["Mwahaha… tu as besoin de moi ?", "Clique, si tu l'oses…", "Je connais tous tes livres. TOUS.", "Encore un devoir ? Excellent…"];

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
  const [evil, setEvil] = useState(false);
  const [morphing, setMorphing] = useState(false);
  const [buff, setBuff] = useState(false);
  const [lifting, setLifting] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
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
      if (used.current || busy.current) return;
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

  // Prévient le chat (message d'accueil et ton de l'IA) quand la goutte change de personnage
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("memora:persona", { detail: evil ? "evil" : buff ? "buff" : null }));
  }, [evil, buff]);

  // Easter eggs :
  // ↑ ↑ ↓ ↓ ← → ← → : « Super Goutte » ; → ← → ← ↓ ↓ ↑ ↑ : « Goutte maléfique ». Le même code la remet normale.
  useEffect(() => {
    try {
      setHero(sessionStorage.getItem("memora_hero") === "1");
      setEvil(sessionStorage.getItem("memora_evil") === "1");
      setBuff(sessionStorage.getItem("memora_buff") === "1");
    } catch {}
    const save = (k: string, v: boolean) => {
      try {
        sessionStorage.setItem(k, v ? "1" : "0");
      } catch {}
    };
    const say = (text: string, ms = 4000) => {
      setTip(text);
      setTalking(true);
      setTimeout(() => setTalking(false), 1800);
      setTimeout(() => setTip(null), ms);
    };
    let keys: string[] = [];
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      keys = [...keys, e.key].slice(-8);
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : " ")).slice(-BUFF_WORD.length);
      if (typed === BUFF_WORD) {
        typed = "";
        if (busy.current) return;
        setHero(false);
        setEvil(false);
        save("memora_hero", false);
        save("memora_evil", false);
        setBuff((v) => {
          const next = !v;
          save("memora_buff", next);
          if (next) setTimeout(() => workout(say), 60);
          else say("Repos ! On retourne lire tranquillement.");
          return next;
        });
        return;
      }
      const is = (code: string[]) => code.every((k, i) => keys[i] === k);
      if (is(SECRET)) {
        keys = [];
        setEvil(false);
        setBuff(false);
        save("memora_evil", false);
        save("memora_buff", false);
        setHero((h) => {
          const next = !h;
          save("memora_hero", next);
          if (next) {
            setFlying(true);
            setTimeout(() => setFlying(false), 1600);
            say("Super Goutte à la rescousse !");
          }
          return next;
        });
      } else if (is(SECRET_EVIL)) {
        keys = [];
        setHero(false);
        setBuff(false);
        save("memora_hero", false);
        save("memora_buff", false);
        setEvil((v) => {
          const next = !v;
          save("memora_evil", next);
          setMorphing(true);
          setTimeout(() => setMorphing(false), 1300);
          say(next ? "Mwahahaha ! La Goutte maléfique est de retour…" : "Hein ? Où suis-je ? … Bon, on lit un livre ?", 4500);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /**
   * Séance de sport : la goutte attrape le « o » du logo Memora (en haut à gauche),
   * fait des squats avec, puis le remet à sa place.
   */
  async function workout(say: (t: string, ms?: number) => void) {
    if (busy.current) return;
    busy.current = true;
    setOpen(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const brand = [...document.querySelectorAll<HTMLElement>(".brand span")].find((b) => b.offsetParent && b.textContent === "Memora");
    const node = brand?.firstChild;
    const fab = fabRef.current;
    if (reduce || !brand || !node || node.nodeType !== Node.TEXT_NODE || !fab) {
      say("C'est l'heure de l'entraînement ! Allez, on bosse dur !", 5000);
      busy.current = false;
      return;
    }

    // Position exacte de la lettre « o » (4e lettre) dans le logo
    const range = document.createRange();
    range.setStart(node, 3);
    range.setEnd(node, 4);
    const r = range.getBoundingClientRect();
    const cs = getComputedStyle(brand);

    // Un cache de la couleur du fond pour « vider » la place du o, et le o qui s'envole
    const bg = getComputedStyle(brand.closest(".side") ?? document.body).backgroundColor || "#fff";
    const cover = Object.assign(document.createElement("span"), { className: "o-cover" });
    Object.assign(cover.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: bg });
    const o = Object.assign(document.createElement("span"), { className: "flying-o", textContent: "o" });
    Object.assign(o.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, font: cs.font, color: cs.color, lineHeight: `${r.height}px` });
    document.body.append(cover, o);

    const f = fab.getBoundingClientRect();
    const dx = f.left + f.width / 2 - (r.left + r.width / 2);
    const dy = f.top + 6 - (r.top + r.height / 2);
    const held = `translate(${dx}px, ${dy}px) scale(1.7)`;
    try {
      say("Hop ! J'emprunte ton « o »…", 2200);
      // Vol du logo jusqu'aux bras de la goutte, en arc
      await o.animate(
        [
          { transform: "translate(0, 0) rotate(0) scale(1)" },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 160}px) rotate(360deg) scale(1.4)`, offset: 0.5 },
          { transform: held + " rotate(720deg)" },
        ],
        { duration: 1100, easing: "cubic-bezier(.45,.05,.4,1)", fill: "forwards" },
      ).finished;

      // Squats : le o monte et descend avec la goutte
      setLifting(true);
      for (let i = 1; i <= REPS; i++) setTimeout(() => setTip(`${i} !`), (i - 0.5) * REP_MS);
      await o.animate(
        [{ transform: held }, { transform: `translate(${dx}px, ${dy + 18}px) scale(1.7)` }, { transform: held }],
        { duration: REP_MS, iterations: REPS, easing: "ease-in-out", fill: "forwards" },
      ).finished;
      setLifting(false);
      say("Et toi ? Une page de plus, on y va !", 4500);

      // Retour du o à sa place
      await o.animate([{ transform: held }, { transform: "translate(0, 0) scale(1)" }], { duration: 800, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished;
    } catch {
      // animation interrompue (changement de page) : on nettoie quand même
    } finally {
      cover.remove();
      o.remove();
      setLifting(false);
      busy.current = false;
    }
  }

  // Bulles du coach quand la goutte est musclée
  useEffect(() => {
    if (!buff) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(BUFF_TIPS[Math.floor(Math.random() * BUFF_TIPS.length)]);
      setTalking(true);
      setTimeout(() => setTalking(false), 1500);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [buff]);

  // Bulles : celles du méchant quand la goutte est maléfique
  useEffect(() => {
    if (!evil) return;
    const id = setInterval(() => {
      if (used.current) return;
      setTip(EVIL_TIPS[Math.floor(Math.random() * EVIL_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 30000);
    return () => clearInterval(id);
  }, [evil]);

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
      <div className={`mascot-dock${flying ? " flying" : ""}${evil ? " evil" : ""}${morphing ? " morphing" : ""}${buff ? " buff" : ""}${lifting ? " squatting" : ""}`} hidden={open}>
        {flying && (
          <span className="hero-sparkles" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ ["--i" as string]: i } as React.CSSProperties} />)}
          </span>
        )}
        {morphing && <span className="evil-burst" aria-hidden="true" />}
        {tip && (
          <button type="button" className="mascot-tip" onClick={openAssistant}>
            {tip}
          </button>
        )}
        <button
          type="button"
          ref={fabRef}
          className={`fab mascot${jump ? " jump" : ""}${hover ? " hover" : ""}`}
          onClick={openAssistant}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
          aria-controls="assistant"
          aria-expanded={open}
          aria-label="Ouvrir mon assistant"
          title={evil ? "La Goutte maléfique" : "Mon assistant"}
        >
          <span className="mascot-body">
            <Mascot mood={flying ? "happy" : lifting ? "talk" : mood} size={68} hero={hero} evil={evil} buff={buff} lift={lifting} />
          </span>
          <span className="mascot-shadow" aria-hidden="true" />
        </button>
      </div>
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="assistant" className={`assistant${open ? " open" : ""}${evil ? " evil" : ""}${buff ? " buff" : ""}`} aria-label="Assistant de lecture">
        <span className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <span className="row" style={{ gap: 10 }}>
            <span className="mascot-mini">{open && <Mascot mood={ai} size={44} hero={hero} evil={evil} buff={buff} />}</span>
            <strong>{evil ? "La Goutte maléfique" : buff ? "Coach Goutte" : "Mon assistant"}</strong>
          </span>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        {children}
      </aside>
    </>
  );
}
