"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** Vérifie toutes les 10 s s'il y a du nouveau ; si oui, met la page à jour sans la recharger. */
export default function LiveRefresh({ url, every = 20_000 }: { url: string; every?: number }) {
  const router = useRouter();
  const last = useRef<string | null>(null);
  useEffect(() => {
    let stop = false;
    async function check() {
      if (document.hidden) return;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return;
        const { stamp } = await res.json();
        if (last.current !== null && stamp !== last.current && !stop) router.refresh();
        last.current = stamp;
      } catch {}
    }
    check();
    const id = setInterval(check, every);
    const onVisible = () => !document.hidden && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url, every, router]);
  return null;
}
