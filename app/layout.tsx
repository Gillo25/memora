import type { Metadata } from "next";
import "@fontsource/roboto/500.css";
import "@fontsource/permanent-marker/400.css";
import "@fontsource/roboto/700.css";
import "@fontsource/roboto/800.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/atkinson-hyperlegible/400-italic.css";
import "./globals.css";
import RetroMode from "@/components/RetroMode";

export const metadata: Metadata = {
  title: "Memora — la bibliothèque qui apprend à chercher",
  description: "Prototype de plateforme éducative pour l'école obligatoire du canton de Genève : bibliothèque libre, devoirs et assistant pédagogique IA.",
  appleWebApp: { capable: true, title: "Memora", statusBarStyle: "default" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <RetroMode />{children}</body>
    </html>
  );
}
