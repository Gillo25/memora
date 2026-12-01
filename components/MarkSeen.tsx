"use client";

import { useEffect } from "react";

/**
 * Retient la date de la visite de « Mes devoirs » quand l'élève quitte la page :
 * pendant la visite, les nouveautés gardent leur pastille « Nouveau » ;
 * à la visite suivante, elles ne sont plus nouvelles.
 */
export default function MarkSeen({ cookieName }: { cookieName: string }) {
  useEffect(() => {
    const save = () => {
      document.cookie = `${cookieName}=${encodeURIComponent(new Date().toISOString())}; path=/; max-age=31536000; samesite=lax`;
    };
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [cookieName]);
  return null;
}
