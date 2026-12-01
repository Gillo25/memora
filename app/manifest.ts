import type { MetadataRoute } from "next";

/** Permet d'ajouter Memora à l'écran d'accueil du téléphone : il s'ouvre alors comme une app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Memora",
    short_name: "Memora",
    description: "La bibliothèque scolaire qui aide à comprendre, pas à copier.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f9fd",
    theme_color: "#0e8bdb",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
