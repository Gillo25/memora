"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Quand l'élève ouvre « Mes devoirs », on retient la date : le compteur de nouveautés repart à zéro. */
export default function MarkSeen({ cookieName, hasNew }: { cookieName: string; hasNew: boolean }) {
  const router = useRouter();
  useEffect(() => {
    document.cookie = `${cookieName}=${encodeURIComponent(new Date().toISOString())}; path=/; max-age=31536000; samesite=lax`;
    if (hasNew) router.refresh();
  }, [cookieName, hasNew, router]);
  return null;
}
