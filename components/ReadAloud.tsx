"use client";

import { useEffect, useState } from "react";

/** Lecture à voix haute avec la synthèse vocale du navigateur, plus réglages de confort. */
export default function ReadAloud({ text, targetId }: { text: string; targetId: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const [big, setBig] = useState(false);
  const [dys, setDys] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const el = document.getElementById(targetId);
    el?.classList.toggle("big", big);
    el?.classList.toggle("dys", dys);
  }, [big, dys, targetId]);

  function toggle() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text.slice(0, 6000));
    u.lang = "fr-FR";
    u.rate = 0.95;
    const fr = synth.getVoices().find((v) => v.lang.startsWith("fr"));
    if (fr) u.voice = fr;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  }

  return (
    <div className="row" style={{ gap: 8 }}>
      {supported && (
        <button type="button" className="btn ghost sm" onClick={toggle} aria-pressed={speaking}>
          {speaking ? "Arrêter la lecture" : "Écouter le texte"}
        </button>
      )}
      <button type="button" className="pill" aria-pressed={big} onClick={() => setBig(!big)}>Texte plus grand</button>
      <button type="button" className="pill" aria-pressed={dys} onClick={() => setDys(!dys)}>Police lisible (dys)</button>
    </div>
  );
}
