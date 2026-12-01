"use client";

import { useEffect } from "react";

/**
 * Marque les nouveautés comme vues dès que l'élève ouvre « Mes devoirs » :
 * le badge rouge disparaît tout de suite du menu (même si l'élève ouvre un livre depuis la liste).
 * La page affichée garde ses pastilles « Nouveau » ; à la visite suivante, elles ne sont plus nouvelles.
 */
export default function MarkSeen({ cookieName }: { cookieName: string }) {
  useEffect(() => {
    const save = () => {
      document.cookie = `${cookieName}=${encodeURIComponent(new Date().toISOString())}; path=/; max-age=31536000; samesite=lax`;
    };
    save();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [cookieName]);
  return null;
}
