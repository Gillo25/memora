import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/nunito";
import "./globals.css";

export const metadata: Metadata = {
  title: "Memora — la bibliothèque qui apprend à chercher",
  description: "Prototype de plateforme éducative pour l'école obligatoire du canton de Genève : bibliothèque libre, devoirs et assistant pédagogique IA.",
  appleWebApp: { capable: true, title: "Memora", statusBarStyle: "default" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
