"use client";

import { useCallback, useRef, useState } from "react";

/** Envoie une requête POST et lit la réponse texte au fur et à mesure. */
export function useStream() {
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (url: string, payload: unknown, onText: (full: string) => void) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    let full = "";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const msg = await res.text().catch(() => "");
        throw new Error(msg || `Erreur ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        onText(full);
      }
      return { ok: true as const, text: full };
    } catch (e) {
      if ((e as Error).name === "AbortError") return { ok: false as const, text: full, error: "" };
      return { ok: false as const, text: full, error: (e as Error).message };
    } finally {
      setLoading(false);
    }
  }, []);

  return { run, loading };
}
