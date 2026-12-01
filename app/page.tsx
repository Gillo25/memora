import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { homeFor } from "@/lib/users";

export default async function Home() {
  const user = await currentUser();
  // Sur téléphone et tablette : déjà connecté, on ouvre directement son espace (comme une app).
  const ua = (await headers()).get("user-agent") ?? "";
  if (user && /Mobi|Android|iPhone|iPad|iPod/i.test(ua)) redirect(homeFor(user));
  const cta = user ? homeFor(user) : "/connexion";
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link href="/" className="brand"><img src="/logo-m.webp" alt="" /><span>Memora</span></Link>
          <nav className="row top-links" aria-label="Accueil">
            <a href="#fonctionnalites" style={{ color: "var(--body)", textDecoration: "none" }}>Fonctionnalités</a>
            <a href="#ia" style={{ color: "var(--body)", textDecoration: "none" }}>L'assistant IA</a>
            <a href="#sources" style={{ color: "var(--body)", textDecoration: "none" }}>Sources</a>
            <Link href={cta} className="btn">{user ? "Mon espace" : "Se connecter"}</Link>
          </nav>
        </div>
      </header>

      <section className="wrap" style={{ padding: "56px 24px", display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center" }}>
        <div className="stack" style={{ flex: "1 1 480px", gap: 20 }}>
          <span className="info" style={{ alignSelf: "flex-start", borderRadius: 999, padding: "6px 14px", fontWeight: 600, fontSize: 14 }}>
            École obligatoire · Canton de Genève · 1P à 11e
          </span>
          <h1 style={{ fontSize: "clamp(34px, 5vw, 54px)" }}>La bibliothèque qui apprend aux élèves à trouver les réponses eux-mêmes</h1>
          <p style={{ fontSize: 19, color: "var(--body)" }}>
            Memora réunit des ressources libres adaptées à chaque âge et un assistant pédagogique basé sur l'IA.
            Il explique, pose des questions et renvoie au bon passage du texte, sans jamais faire le travail à la place de l'élève.
          </p>
          <div className="row">
            <Link href={user ? cta : "/connexion#demo"} className="btn">Essayer Memora</Link>
            <a href="#fonctionnalites" className="btn ghost desktop-only">Découvrir</a>
            <Link href={cta} className="btn ghost mobile-only">{user ? "Mon espace" : "Se connecter"}</Link>
          </div>
        </div>
        <div style={{ flex: "1 1 340px", display: "flex", justifyContent: "center" }}>
          <img src="/logo.webp" alt="Logo Memora : une bibliothèque en forme de M" style={{ width: "100%", maxWidth: 420, height: "auto" }} />
        </div>
      </section>

      <section id="fonctionnalites" style={{ background: "#fff", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="wrap stack" style={{ padding: "56px 24px", gap: 24 }}>
          <h2 style={{ fontSize: 34 }}>Ce qui fonctionne dans ce prototype</h2>
          <div className="grid">
            {[
              ["Bibliothèque réelle", "Des articles complets de Vikidia (8-13 ans) et Wikipédia, choisis par matière et par niveau, plus une recherche sur tout le catalogue."],
              ["Lecteur accessible", "Lecture à voix haute, texte agrandi et police adaptée aux élèves dys."],
              ["Assistant IA de lecture", "Il répond sur le texte ouvert, explique les mots, pose des questions et donne des indices, jamais la réponse finale."],
              ["Comprendre mes erreurs", "L'élève colle son exercice ou en prend une photo : l'IA explique les erreurs sans donner la correction."],
              ["Création pour l'enseignant", "Exercices, quiz et fiches de révision générés à partir d'une ressource, avec un corrigé réservé à l'enseignant."],
              ["Comptes par rôle", "Élève, enseignant, parent et administrateur, chacun avec son espace."],
            ].map(([t, d]) => (
              <div key={t} className="soft stack" style={{ gap: 6, padding: 20 }}>
                <h3>{t}</h3>
                <p style={{ color: "var(--body)" }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="ia" style={{ background: "var(--ink)", color: "#fff" }}>
        <div className="wrap stack" style={{ padding: "56px 24px", gap: 16, maxWidth: 900 }}>
          <span style={{ color: "#7dd3fc", fontWeight: 600 }}>Principe fondamental</span>
          <h2 style={{ fontSize: 34 }}>L'IA ne donne jamais la réponse finale</h2>
          <p style={{ color: "#cbd5e1" }}>
            L'assistant s'appuie sur le questionnement, les indices progressifs, des explications adaptées à l'âge et le texte de la bibliothèque.
            Si un élève demande « fais mon devoir », il refuse gentiment et l'aide à démarrer.
          </p>
        </div>
      </section>

      <section id="sources" className="wrap stack" style={{ padding: "56px 24px", gap: 12 }}>
        <h2 style={{ fontSize: 30 }}>Sources et licences</h2>
        <p style={{ color: "var(--body)", maxWidth: 820 }}>
          Les textes viennent de <a href="https://fr.vikidia.org">Vikidia</a> (licence CC BY-SA 3.0) et de{" "}
          <a href="https://fr.wikipedia.org">Wikipédia</a> (licence CC BY-SA 4.0). Chaque page indique sa source, ses auteurs et sa licence.
          Les manuels officiels pourront être intégrés avec l'accord de leurs éditeurs.
        </p>
      </section>

      <footer style={{ background: "var(--ink)", color: "#cbd5e1" }}>
        <div className="wrap row between" style={{ padding: "24px" }}>
          <span><strong style={{ color: "#fff" }}>Memora</strong> · Prototype pour l'appel d'offres du DIP, canton de Genève</span>
          <span>© 2026 Memora</span>
        </div>
      </footer>
    </>
  );
}
