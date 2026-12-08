"use client";

import { useEffect, useRef, useState } from "react";
import UltimateShow from "./UltimateShow";
import ThemeScene, { type SceneKind } from "./ThemeScenes";
import Mascot, { type DragonPose, type MascotMood } from "./Mascot";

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
const ULTIMATE_WORD = "ultime"; // taper « ultime » : séquence finale et forme « Goutte Astrale »
const ASTRAL_TIPS = ["Chaque page lue allume une étoile.", "Forme astrale : ta curiosité est ma puissance.", "Même les étoiles ont commencé par une étincelle. Lis une page !", "L'univers est un grand livre. On l'ouvre ?"];
const TEAM_WORD = "team"; // taper « team » : la goutte peint les prénoms de l'équipe au pinceau
const TEAM = [
  { name: "Gilbert", color: "#1d6fe0" },
  { name: "Vasco", color: "#7c3aed" },
  { name: "Yohan", color: "#0d9488" },
];
const DRAGON_WORD = "dragon"; // taper « dragon » : la « Goutte Dragon » et son enchaînement d'arts martiaux
const DRAGON_TIPS = ["Une page à la fois, jeune lecteur.", "Ton esprit est ton arme la plus forte.", "Concentration… respiration… lecture !", "Le dragon ne recule devant aucun devoir."];
// Enchaînement : [pose, durée en ms]
const COMBO: [DragonPose, number][] = [
  ["guard", 380], ["punchL", 170], ["guard", 110], ["punchR", 170], ["guard", 110], ["punchL", 150], ["punchR", 150],
  ["guard", 160], ["kick", 280], ["guard", 140], ["punchR", 150], ["punchL", 150], ["kick", 260], ["guard", 420],
];
const OLD_TIPS = ["De mon temps, les livres étaient en papier !", "Aïe, mon dos… Allez, on lit un chapitre ?", "Quand j'étais jeune, on cherchait dans le dictionnaire !", "Approche, que je te raconte une histoire…"];
const ROBOT_TIPS = ["BIP BOUP. Analyse de ta bibliothèque : 100 % prête.", "Une page lue = +10 points d'expérience.", "Calcul terminé : tu peux le faire !", "Mode turbo-lecture disponible. Clique sur moi."];
const JAPAN_TIPS = ["Un samouraï lit une page par jour. Chaque jour.", "La patience est le sabre du lecteur.", "Même le mont Fuji se gravit pas à pas.", "Ganbatte ! Ouvre un livre, je t'accompagne."];
const NOEL_TIPS = ["Oh oh oh ! Un livre par jour, et la hotte se remplit de savoir.", "Mes lutins ont rangé ta bibliothèque. Choisis un livre !", "Une question ? Je l'emballe en indice, avec un joli ruban.", "Il neige dehors : parfait pour lire au chaud."];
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
  const [lifting, setLifting] = useState(false); // squats
  const [carry, setCarry] = useState(false); // bras levés : porte le « o »
  const [dragon, setDragon] = useState(false);
  const [old, setOld] = useState(false); // mode « retro » (calque noir et blanc géré par RetroMode)
  const [robot, setRobot] = useState(false); // mode « futur » (ville néon gérée par RetroMode)
  const [santa, setSanta] = useState(false); // mode « noel » (neige gérée par RetroMode)
  const [samurai, setSamurai] = useState(false); // mode « japan » (décor géré par RetroMode)
  const [ride, setRide] = useState(0);
  const [astral, setAstral] = useState(false); // forme ultime (après « ultime »)
  const [ultimate, setUltimate] = useState(false); // séquence de film en cours
  const astralRef = useRef(false);
  useEffect(() => {
    astralRef.current = astral;
  }, [astral]); // tour en traîneau en cours (clé d'animation)
  const [show, setShow] = useState<null | { pose: DragonPose; phase: "enter" | "combo" | "finale" | "impact" | "exit"; n: number }>(null);
  const fighterRef = useRef<HTMLDivElement>(null);
  const painterRef = useRef<HTMLDivElement>(null);
  const nameRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [team, setTeam] = useState<null | { line: number; phase: "paint" | "hold" | "erase"; color: string }>(null);
  const [trip, setTrip] = useState<"" | "go" | "tug">(""); // en route vers le logo / tire sur le « o »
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
    window.dispatchEvent(new CustomEvent("memora:persona", { detail: astral ? "astral" : samurai ? "samurai" : santa ? "noel" : robot ? "robot" : old ? "old" : evil ? "evil" : buff ? "buff" : dragon ? "dragon" : null }));
    // Une transformation de la goutte éteint le mode rétro
    if (evil || buff || dragon || hero || astral) window.dispatchEvent(new Event("memora:retro-off"));
  }, [evil, buff, dragon, hero, old, robot, santa, samurai, astral]);

  // Décor de fond du site selon la forme de la goutte
  const skin: SceneKind | null = astral ? "astral" : evil ? "evil" : buff ? "buff" : dragon ? "dragon" : hero ? "hero" : null;
  useEffect(() => {
    const html = document.documentElement;
    for (const k of ["hero", "evil", "buff", "dragon", "astral"]) html.classList.toggle(`skin-${k}`, skin === k);
    html.classList.toggle("has-scene", !!skin);
    return () => {
      html.classList.remove("has-scene", "skin-hero", "skin-evil", "skin-buff", "skin-dragon", "skin-astral");
    };
  }, [skin]);

  // Une autre transformation remplace la forme astrale
  useEffect(() => {
    if (!(hero || evil || buff || dragon || old || robot || santa || samurai)) return;
    setAstral(false);
    try {
      sessionStorage.setItem("memora_astral", "0");
    } catch {}
  }, [hero, evil, buff, dragon, old, robot, santa, samurai]);

  // Bulles de la Goutte Astrale
  useEffect(() => {
    if (!astral) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(ASTRAL_TIPS[Math.floor(Math.random() * ASTRAL_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [astral]);

  // Fin de la séquence « ultime » : la goutte garde sa forme astrale
  function endUltimate() {
    setUltimate(false);
    setHero(false);
    setEvil(false);
    setBuff(false);
    setDragon(false);
    try {
      for (const k of ["memora_hero", "memora_evil", "memora_buff", "memora_dragon"]) sessionStorage.setItem(k, "0");
      sessionStorage.setItem("memora_astral", "1");
    } catch {}
    window.dispatchEvent(new Event("memora:retro-off"));
    setAstral(true);
    busy.current = false;
    setJump(true);
    setTimeout(() => setJump(false), 700);
    setTip("Forme ultime : Goutte Astrale. Ensemble, on va lire jusqu'aux étoiles !");
    setTimeout(() => setTip(null), 5500);
  }

  // Thèmes « retro » et « futur » (gérés par RetroMode) : la goutte devient vieille ou robot, les autres déguisements s'enlèvent
  useEffect(() => {
    try {
      const t = sessionStorage.getItem("memora_theme");
      setOld(t === "retro");
      setRobot(t === "futur");
      setSanta(t === "noel");
      setSamurai(t === "japan");
    } catch {}
    const on = (e: Event) => {
      const m = (e as CustomEvent<"retro" | "futur" | "noel" | "japan" | null>).detail;
      setOld(m === "retro");
      setRobot(m === "futur");
      setSanta(m === "noel");
      setSamurai(m === "japan");
      if (!m) return;
      setHero(false);
      setEvil(false);
      setBuff(false);
      setDragon(false);
      try {
        for (const k of ["memora_hero", "memora_evil", "memora_buff", "memora_dragon"]) sessionStorage.setItem(k, "0");
      } catch {}
      if (m === "noel") {
        // Tour de traîneau au milieu de l'écran, puis retour dans son coin
        if (busy.current) return;
        busy.current = true;
        setTip(null);
        setRide((n) => n + 1);
        setTimeout(() => {
          setRide(0);
          busy.current = false;
          setTip("Oh oh oh ! Joyeux Noël ! Le plus beau cadeau, c'est un bon livre.");
          setTimeout(() => setTip(null), 5000);
        }, 8200);
        return;
      }
      setTip(m === "retro" ? "Hein ? Qu'est-ce que tu dis ? … Ah, bonjour petit !" : m === "japan" ? "Konnichiwa ! Le samouraï de la lecture est prêt." : "SYSTÈME EN LIGNE. Bonjour, humain lecteur.");
      setTimeout(() => setTip(null), 4500);
    };
    window.addEventListener("memora:theme", on);
    return () => window.removeEventListener("memora:theme", on);
  }, []);

  // Bulles de la goutte de Noël
  useEffect(() => {
    if (!santa) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(NOEL_TIPS[Math.floor(Math.random() * NOEL_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [santa]);

  // Bulles du samouraï
  useEffect(() => {
    if (!samurai) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(JAPAN_TIPS[Math.floor(Math.random() * JAPAN_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [samurai]);

  // Bulles du robot
  useEffect(() => {
    if (!robot) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(ROBOT_TIPS[Math.floor(Math.random() * ROBOT_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [robot]);

  // Bulles du papy
  useEffect(() => {
    if (!old) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(OLD_TIPS[Math.floor(Math.random() * OLD_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [old]);

  // Easter eggs :
  // ↑ ↑ ↓ ↓ ← → ← → : « Super Goutte » ; → ← → ← ↓ ↓ ↑ ↑ : « Goutte maléfique ». Le même code la remet normale.
  useEffect(() => {
    try {
      setHero(sessionStorage.getItem("memora_hero") === "1");
      setEvil(sessionStorage.getItem("memora_evil") === "1");
      setBuff(sessionStorage.getItem("memora_buff") === "1");
      setDragon(sessionStorage.getItem("memora_dragon") === "1");
      setAstral(sessionStorage.getItem("memora_astral") === "1");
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
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : " ")).slice(-8);
      if (typed.endsWith(ULTIMATE_WORD)) {
        typed = "";
        if (busy.current) return;
        if (astralRef.current) {
          setAstral(false);
          save("memora_astral", false);
          say("La Goutte Astrale retourne parmi les étoiles. À bientôt !");
          return;
        }
        busy.current = true;
        setOpen(false);
        setTip(null);
        setUltimate(true);
        return;
      }
      if (typed.endsWith(TEAM_WORD)) {
        typed = "";
        if (!busy.current) setTimeout(() => paintTeam(say), 30);
        return;
      }
      if (typed.endsWith(DRAGON_WORD)) {
        typed = "";
        if (busy.current) return;
        for (const [set, k] of [[setHero, "memora_hero"], [setEvil, "memora_evil"], [setBuff, "memora_buff"]] as const) {
          set(false);
          save(k, false);
        }
        setDragon((v) => {
          const next = !v;
          save("memora_dragon", next);
          if (next) setTimeout(() => kungfu(say), 60);
          else say("Le dragon retourne méditer. On reprend la lecture ?");
          return next;
        });
        return;
      }
      if (typed.endsWith(BUFF_WORD)) {
        typed = "";
        if (busy.current) return;
        setHero(false);
        setEvil(false);
        setDragon(false);
        save("memora_hero", false);
        save("memora_evil", false);
        save("memora_dragon", false);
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
        setDragon(false);
        save("memora_dragon", false);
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
        setDragon(false);
        save("memora_hero", false);
        save("memora_buff", false);
        save("memora_dragon", false);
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
   * Séance de sport : la goutte traverse l'écran jusqu'au logo Memora (en haut à gauche),
   * arrache le « o », le ramène dans son coin, fait des squats avec, puis le relance à sa place.
   */
  async function workout(say: (t: string, ms?: number) => void) {
    if (busy.current) return;
    busy.current = true;
    setOpen(false);
    setTip(null);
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
    const bg = getComputedStyle(brand.closest(".side") ?? document.body).backgroundColor || "#fff";

    // Copie du « o » posée exactement sur l'original (invisible tant qu'il n'est pas arraché)
    const o = Object.assign(document.createElement("span"), { className: "flying-o", textContent: "o" });
    Object.assign(o.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, font: cs.font, color: cs.color, lineHeight: `${r.height}px` });
    const cover = Object.assign(document.createElement("span"), { className: "o-cover" });
    Object.assign(cover.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: bg });
    document.body.append(o);

    // Décalage entre le haut de la tête de la goutte et la lettre
    const f = fab.getBoundingClientRect();
    const dx = f.left + f.width / 2 - (r.left + r.width / 2);
    const dy = f.top + 6 - (r.top + r.height / 2);
    // Trajet en sautillant : 7 petits bonds
    const hops = (from: number, to: number, extraY = 0) =>
      Array.from({ length: 8 }, (_, i) => {
        const t = from + ((to - from) * i) / 7;
        const lift = i % 2 ? -26 : 0;
        return { x: -dx * t, y: -dy * t + lift + extraY };
      });
    const fabFrames = (pts: { x: number; y: number }[]) => pts.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` }));
    const held = (x: number, y: number) => `translate(${x + dx}px, ${y + dy - 10}px) scale(1.7)`;

    try {
      say("Attends, je reviens…", 1500);
      await new Promise((res) => setTimeout(res, 700));
      setTip(null);

      // 1. La goutte traverse l'écran jusqu'au logo
      setTrip("go");
      await fab.animate(fabFrames(hops(0, 1)), { duration: 1500, easing: "linear", fill: "forwards" }).finished;

      // 2. Elle tire sur le « o » qui résiste… puis l'arrache
      setTrip("tug");
      const base = `translate(${-dx}px, ${-dy}px)`;
      const pull = `translate(${-dx + 10}px, ${-dy + 8}px)`;
      await Promise.all([
        fab.animate([{ transform: base }, { transform: pull }, { transform: base }], { duration: 300, iterations: 3, fill: "forwards" }).finished,
        o.animate(
          [{ transform: "rotate(0)" }, { transform: "translate(3px, 2px) rotate(-14deg)" }, { transform: "translate(-2px, 1px) rotate(10deg)" }, { transform: "rotate(0)" }],
          { duration: 300, iterations: 3, fill: "forwards" },
        ).finished,
      ]);
      document.body.append(cover);
      o.style.zIndex = "61";
      setCarry(true);
      await o.animate([{ transform: "translate(0, 0) scale(1)" }, { transform: "translate(6px, -22px) scale(1.9) rotate(20deg)" }, { transform: held(-dx, -dy) }], {
        duration: 420,
        easing: "ease-out",
        fill: "forwards",
      }).finished;
      setTrip("");

      // 3. Retour dans son coin en portant le « o » au-dessus de la tête
      const back = hops(1, 0);
      await Promise.all([
        fab.animate(fabFrames(back), { duration: 1500, easing: "linear", fill: "forwards" }).finished,
        o.animate(back.map((p) => ({ transform: held(p.x, p.y) })), { duration: 1500, easing: "linear", fill: "forwards" }).finished,
      ]);
      fab.getAnimations().forEach((a) => a.cancel());

      // 4. Squats : le « o » monte et descend avec la goutte
      setLifting(true);
      for (let i = 1; i <= REPS; i++) setTimeout(() => setTip(`${i} !`), (i - 0.5) * REP_MS);
      await o.animate([{ transform: held(0, 0) }, { transform: held(0, 18) }, { transform: held(0, 0) }], {
        duration: REP_MS,
        iterations: REPS,
        easing: "ease-in-out",
        fill: "forwards",
      }).finished;
      setLifting(false);
      setCarry(false);
      say("Et toi ? Une page de plus, on y va ! Tiens, je te le rends.", 4500);

      // 5. Il relance le « o » dans le logo
      await o.animate(
        [
          { transform: held(0, 0) },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 140}px) rotate(-360deg) scale(1.3)`, offset: 0.5 },
          { transform: "translate(0, 0) rotate(-720deg) scale(1)" },
        ],
        { duration: 1000, easing: "cubic-bezier(.3,.6,.3,1)", fill: "forwards" },
      ).finished;
    } catch {
      // animation interrompue (changement de page) : on nettoie quand même
    } finally {
      fab.getAnimations().forEach((a) => a.cancel());
      cover.remove();
      o.remove();
      setTrip("");
      setCarry(false);
      setLifting(false);
      busy.current = false;
    }
  }

  /**
   * Spectacle de la Goutte Dragon : elle grandit et vient au milieu de l'écran,
   * enchaîne coups de poing et coups de pied dans le vide, puis finit par un coup de pied haut
   * en gros plan (silhouette noir et blanc, effet dramatique).
   */
  /**
   * « team » : la goutte sort un pinceau, peint les prénoms de l'équipe en gros au milieu de l'écran
   * (un par ligne), les laisse le temps de les lire, puis efface tout et retourne dans son coin.
   */
  async function paintTeam(say: (t: string, ms?: number) => void) {
    if (busy.current) return;
    busy.current = true;
    setOpen(false);
    setTip(null);
    const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = fabRef.current?.getBoundingClientRect();
    const SIZE = 120;
    const TIP = { x: SIZE * 0.97, y: SIZE * 1.02 }; // pointe du pinceau dans le dessin de la goutte
    const at = (x: number, y: number) => `translate(${x - TIP.x}px, ${y - TIP.y}px)`;
    let pos = f ? { x: f.left + f.width / 2, y: f.top + f.height / 2 } : { x: window.innerWidth - 60, y: window.innerHeight - 60 };
    const move = async (x: number, y: number, duration: number, wave = false) => {
      const el = painterRef.current;
      if (!el) return;
      const from = at(pos.x, pos.y);
      const frames: Keyframe[] = [{ transform: from }];
      if (wave) {
        // Petits mouvements de haut en bas, comme des coups de pinceau
        for (let k = 1; k < 8; k++) {
          const t = k / 8;
          frames.push({ transform: at(pos.x + (x - pos.x) * t, pos.y + (y - pos.y) * t + (k % 2 ? -14 : 10)), offset: t });
        }
      }
      frames.push({ transform: at(x, y) });
      pos = { x, y };
      await el.animate(frames, { duration: reduced ? 1 : duration, easing: wave ? "linear" : "cubic-bezier(.4,.1,.3,1)", fill: "forwards" }).finished;
    };
    try {
      setTeam({ line: -1, phase: "paint", color: TEAM[0].color });
      await wait(40);
      const lines = nameRefs.current.map((n) => n?.getBoundingClientRect());
      // Sort de son coin jusqu'au début du premier prénom
      await move(pos.x, pos.y, 1);
      for (let i = 0; i < TEAM.length; i++) {
        const r = lines[i];
        if (!r) continue;
        const y = r.top + r.height * 0.62;
        await move(r.left - 6, y, i === 0 ? 800 : 380);
        setTeam({ line: i, phase: "paint", color: TEAM[i].color });
        await move(r.right + 4, y, 1150, true);
      }
      // Recule pour admirer son œuvre
      const last = lines[lines.length - 1];
      if (last) await move(Math.min(window.innerWidth - 40, last.right + 140), last.bottom + 40, 600);
      setTeam({ line: TEAM.length, phase: "hold", color: TEAM[TEAM.length - 1].color });
      await wait(3200);
      setTeam({ line: TEAM.length, phase: "erase", color: TEAM[TEAM.length - 1].color });
      await wait(750);
      await move(f ? f.left + f.width / 2 : window.innerWidth - 60, f ? f.top + f.height / 2 : window.innerHeight - 60, 700);
    } catch {
      // interrompu
    } finally {
      setTeam(null);
      busy.current = false;
      say("Une belle équipe ! Allez, au boulot tous ensemble.", 4000);
    }
  }

  async function kungfu(say: (t: string, ms?: number) => void) {
    if (busy.current) return;
    busy.current = true;
    setOpen(false);
    setTip(null);
    const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      say("Le dragon s'éveille. Concentration, jeune lecteur !", 5000);
      busy.current = false;
      return;
    }
    const f = fabRef.current?.getBoundingClientRect();
    try {
      setShow({ pose: "guard", phase: "enter", n: 0 });
      await wait(30);
      const el = fighterRef.current;
      if (el && f) {
        // Part de son coin, grandit et vient au centre
        const dx = f.left + f.width / 2 - window.innerWidth / 2;
        const dy = f.top + f.height / 2 - window.innerHeight / 2;
        await el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.3)` }, { transform: "translate(0, -40px) scale(1.08)", offset: 0.7 }, { transform: "none" }], {
          duration: 900,
          easing: "cubic-bezier(.3,.7,.3,1)",
        }).finished;
      }
      let n = 0;
      for (const [pose, ms] of COMBO) {
        setShow({ pose, phase: "combo", n: ++n });
        await wait(ms);
      }
      // Finale : prise d'élan, puis coup de pied haut en gros plan
      setShow({ pose: "guard", phase: "finale", n: ++n });
      await wait(650);
      setShow({ pose: "highkick", phase: "impact", n: ++n });
      await wait(1900);
      setShow({ pose: "guard", phase: "exit", n: ++n });
      const el2 = fighterRef.current;
      if (el2 && f) {
        const dx = f.left + f.width / 2 - window.innerWidth / 2;
        const dy = f.top + f.height / 2 - window.innerHeight / 2;
        await el2.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(.3)` }], { duration: 650, easing: "ease-in", fill: "forwards" }).finished;
      }
    } catch {
      // interrompu
    } finally {
      setShow(null);
      busy.current = false;
      say("Le dragon veille sur ta lecture. Une page à la fois !", 4500);
    }
  }

  // Bulles du maître quand la goutte est en mode dragon
  useEffect(() => {
    if (!dragon) return;
    const id = setInterval(() => {
      if (used.current || busy.current) return;
      setTip(DRAGON_TIPS[Math.floor(Math.random() * DRAGON_TIPS.length)]);
      setTimeout(() => setTip(null), 5000);
    }, 25000);
    return () => clearInterval(id);
  }, [dragon]);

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
      <div className={`mascot-dock${flying ? " flying" : ""}${evil ? " evil" : ""}${morphing ? " morphing" : ""}${buff ? " buff" : ""}${lifting ? " squatting" : ""}${trip ? " traveling" : ""}${dragon ? " dragon" : ""}${old ? " old" : ""}${robot ? " robot" : ""}${santa ? " santa" : ""}${samurai ? " samurai" : ""}${astral ? " astral" : ""}`} hidden={open || !!show || !!ride || !!team || ultimate}>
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
            <Mascot mood={flying ? "happy" : trip === "tug" ? "oops" : lifting ? "talk" : trip === "go" ? "idle" : mood} size={68} hero={hero} evil={evil} buff={buff} lift={carry || lifting || trip === "tug"} dragon={dragon} old={old} robot={robot} santa={santa} samurai={samurai} astral={astral} />
          </span>
          <span className="mascot-shadow" aria-hidden="true" />
        </button>
      </div>
      {show && (
        <div className={`dragon-stage ${show.phase}`} aria-hidden="true">
          {(show.phase === "finale" || show.phase === "impact") && <span className="dragon-lines" />}
          <div className="dragon-fighter" ref={fighterRef}>
            <div key={show.n} className={`dragon-move${show.pose !== "guard" ? " strike" : ""}`}>
              <Mascot dragon pose={show.pose} size={230} follow={false} mood={show.pose === "guard" ? "idle" : "talk"} />
            </div>
          </div>
          {show.phase === "impact" && <span className="dragon-shout">HAAA !</span>}
        </div>
      )}
      {skin && <ThemeScene key={skin} kind={skin} />}
      {ultimate && <UltimateShow onDone={endUltimate} />}
      {team && (
        <div className={`team-stage ${team.phase}`} aria-hidden="true">
          <svg width="0" height="0" style={{ position: "absolute" }}>
            <filter id="team-brush">
              <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" />
              <feDisplacementMap in="SourceGraphic" scale="5" />
            </filter>
          </svg>
          <div className="team-names">
            {TEAM.map((m, i) => (
              <span
                key={m.name}
                ref={(el) => {
                  nameRefs.current[i] = el;
                }}
                className={`team-name${team.line > i || team.phase !== "paint" ? " done" : team.line === i ? " painting" : ""}`}
                style={{ color: m.color }}
              >
                {m.name}
              </span>
            ))}
          </div>
          <div className="team-painter" ref={painterRef}>
            <Mascot mood={team.phase === "hold" ? "happy" : "talk"} size={120} follow={false} brush={team.color} />
          </div>
        </div>
      )}
      {!!ride && (
        <div key={ride} className="santa-ride" aria-hidden="true">
          <div className="sleigh-path">
            <div className="sleigh-bob">
              <span className="sleigh-trail">
                {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ["--i" as string]: i } as React.CSSProperties} />)}
              </span>
              <Sleigh />
              <span className="sleigh-rider">
                <Mascot santa mood="happy" size={110} follow={false} />
              </span>
              <span className="sleigh-shout">Oh oh oh !</span>
            </div>
          </div>
          {[22, 47, 72].map((x, i) => (
            <span key={x} className={`sleigh-gift g${i}`} style={{ left: `${x}vw`, animationDelay: `${3 + i * 1.27}s` }} />
          ))}
        </div>
      )}
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="assistant" className={`assistant${open ? " open" : ""}${evil ? " evil" : ""}${buff ? " buff" : ""}`} aria-label="Assistant de lecture">
        <span className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <span className="row" style={{ gap: 10 }}>
            <span className="mascot-mini">{open && <Mascot mood={ai} size={44} hero={hero} evil={evil} buff={buff} dragon={dragon} old={old} robot={robot} santa={santa} samurai={samurai} astral={astral} />}</span>
            <strong>{astral ? "Goutte Astrale" : samurai ? "Goutte Samouraï" : santa ? "Goutte Noël" : robot ? "Goutte 3000" : old ? "Papy Goutte" : evil ? "La Goutte maléfique" : buff ? "Coach Goutte" : dragon ? "Goutte Dragon" : "Mon assistant"}</strong>
          </span>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        {children}
      </aside>
    </>
  );
}

/** Traîneau tiré par deux rennes (dessin original). La goutte s'assoit dans le traîneau. */
function Sleigh() {
  const deer = (x: number, d: number) => (
    <g transform={`translate(${x} 0)`}>
    <g className="reindeer" style={{ animationDelay: `${d}s` }}>
      {/* bois */}
      <path d="M78 22 l-6 -16 M78 22 l6 -18 M72 12 l-8 -2 M83 10 l8 -4" stroke="#7c4a1e" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* corps */}
      <ellipse cx="44" cy="60" rx="38" ry="18" fill="#a0632d" />
      <path d="M70 54 C76 42 76 32 78 26" stroke="#a0632d" strokeWidth="14" strokeLinecap="round" />
      <ellipse cx="84" cy="28" rx="15" ry="11" fill="#a0632d" />
      <circle cx="98" cy="30" r="5" fill="#ef4444" className="deer-nose" />
      <circle cx="86" cy="24" r="2.6" fill="#1f2937" />
      <path d="M72 20 l-8 -4 l6 10 Z" fill="#8a5426" />
      <ellipse cx="34" cy="64" rx="18" ry="8" fill="#c08850" opacity=".5" />
      {/* pattes en galop */}
      <g className="deer-legs" stroke="#7c4a1e" strokeWidth="6" strokeLinecap="round">
        <path d="M20 72 l-14 16" />
        <path d="M32 74 l-6 20" />
        <path d="M60 72 l14 14" />
        <path d="M68 70 l18 8" />
      </g>
      {/* harnais avec clochette */}
      <path d="M58 46 C62 60 62 70 56 76" stroke="#b91c1c" strokeWidth="5" fill="none" />
      <circle cx="60" cy="62" r="4.5" fill="#facc15" />
    </g>
    </g>
  );
  return (
    <svg className="sleigh-svg" viewBox="0 0 520 150" width="520" height="150">
      {/* rênes */}
      <path d="M150 74 C220 66 260 70 300 64 C340 60 380 70 420 62" stroke="#facc15" strokeWidth="2.5" fill="none" />
      {deer(250, 0)}
      {deer(380, 0.18)}
      {/* traîneau */}
      <path d="M8 132 C30 146 150 146 176 128" stroke="#facc15" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M30 128 v-12 M150 128 v-12" stroke="#facc15" strokeWidth="5" />
      <path d="M14 70 C10 100 22 118 40 118 L150 118 C168 118 176 104 172 86 L160 92 C150 96 60 96 40 90 C30 86 22 78 14 70 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="3" />
      <path d="M40 104 C70 110 130 110 160 102" stroke="#facc15" strokeWidth="3" fill="none" />
      <path d="M14 70 C6 60 10 48 22 50" stroke="#facc15" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
