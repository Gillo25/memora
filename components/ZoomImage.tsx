"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { sized, original } from "@/lib/images";

/** Image nette dans le texte ; un clic l'ouvre en grand. Si la version nette n'existe pas, on garde l'image de base. */
export default function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [shown, setShown] = useState(sized(src));
  const [big, setBig] = useState(original(src));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" className="zoom-btn" onClick={() => setOpen(true)} aria-label={`Agrandir l'image : ${alt}`}>
        <img src={shown} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => shown !== src && setShown(src)} />
        <span className="zoom-hint" aria-hidden="true">⤢ Agrandir</span>
      </button>
      {open && createPortal(
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setOpen(false)}>
          <button type="button" className="btn ghost sm lightbox-close" onClick={() => setOpen(false)}>Fermer ✕</button>
          <img src={big} alt={alt} referrerPolicy="no-referrer" onError={() => big !== shown && setBig(shown)} onClick={(e) => e.stopPropagation()} />
          {alt && <p className="lightbox-caption">{alt}</p>}
        </div>,
        document.body,
      )}
    </>
  );
}
