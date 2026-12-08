import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Mascot from "@/components/Mascot";
import { currentUser } from "@/lib/session";
import { homeFor } from "@/lib/users";
import { CATALOG, SUBJECT_COLORS } from "@/lib/catalog";
import { getCovers, coverFor } from "@/lib/covers";

// Aperçu de la bibliothèque dans le haut de la page
const PREVIEW = ["Volcan", "Fraction", "Moyen Âge", "Genève"];

const ROLES = [
  {
    name: "Élèves",
    items: [
      "Des livres de Vikidia et Wikipédia adaptés à leur niveau",
      "Lecture à voix haute, texte agrandi, police pour les élèves dys",
      "« Comprendre mes erreurs » : une photo de l'exercice suffit",
    ],
  },
  {
    name: "Enseignant·es",
    items: ["Exercices, quiz et fiches créés à partir d'une lecture", "Un corrigé réservé à l'enseignant", "Livres et devoirs partagés avec la classe"],
  },
  {
    name: "Parents",
    items: ["Le suivi des lectures et des devoirs de leur enfant", "Une messagerie directe avec l'enseignant·e"],
  },
];

export default async function Home() {
  const user = await currentUser();
  // Sur téléphone et tablette : déjà connecté, on ouvre directement son espace (comme une app).
  const ua = (await headers()).get("user-agent") ?? "";
  if (user && /Mobi|Android|iPhone|iPad|iPod/i.test(ua)) redirect(homeFor(user));
  const cta = user ? homeFor(user) : "/connexion";

  const preview = PREVIEW.map((p) => CATALOG.find((b) => b.page === p)!).filter(Boolean);
  const covers = await getCovers(preview).catch(() => ({}));

  return (
    <div className="home">
      <header className="home-wrap home-head">
        <Link href="/" className="brand"><img src="/logo-m.webp" alt="" /><span>Memora</span></Link>
        <nav className="top-links" aria-label="Accueil">
          <a href="#espaces">Pour qui</a>
          <a href="#principe">L'assistant</a>
          <a href="#sources">Sources</a>
        </nav>
        <Link href={cta} className="btn home-head-btn">{user ? "Mon espace" : "Se connecter"}</Link>
      </header>

      <section className="home-wrap home-hero">
        <div>
          <p className="eyebrow">École obligatoire genevoise · de la 1P à la 11e</p>
          <h1 className="home-h1">La bibliothèque qui apprend à chercher.</h1>
          <p className="home-lead">
            Des lectures libres choisies pour chaque âge, et une goutte qui pose des questions et montre le bon passage du texte.
            Elle ne fait jamais le travail à la place de l'élève.
          </p>
          <div className="row" style={{ marginTop: 32 }}>
            <Link href={user ? cta : "/connexion#demo"} className="btn">Essayer Memora</Link>
            <a href="#principe" className="btn ghost">Voir comment elle aide</a>
          </div>
        </div>

        <div className="hero-preview" aria-label="Aperçu de la bibliothèque d'un élève">
          <div className="hero-preview-head">
            <strong>Ma bibliothèque</strong>
            <span className="small muted">6P · Léa</span>
          </div>
          <div className="hero-books">
            {preview.map((b) => {
              const cover = coverFor(covers, b.source, b.page)?.url;
              return (
                <span key={b.page} className={cover ? "cover mini has-img" : "cover mini"} style={{ background: SUBJECT_COLORS[b.subject] }}>
                  <span className="s">{b.subject}</span>
                  {cover && <img className="cover-img" src={cover} alt="" referrerPolicy="no-referrer" />}
                  <span className="t">{b.title}</span>
                </span>
              );
            })}
          </div>
          <div className="hero-say">
            <Mascot mood="talk" size={46} />
            <p className="say-bubble">Les fractions te posent problème ? Ouvre « Les fractions », je te montre le passage sur le dénominateur.</p>
          </div>
        </div>
      </section>

      <section id="espaces" className="home-band">
        <div className="home-wrap" style={{ paddingTop: 72, paddingBottom: 72 }}>
          <h2 className="home-h2" style={{ maxWidth: "22ch" }}>Un espace pour chacun, rien de plus.</h2>
          <div className="roles">
            {ROLES.map((r) => (
              <div key={r.name}>
                <h3>{r.name}</h3>
                <ul className="dots">
                  {r.items.map((it) => <li key={it}>{it}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="principe" className="home-wrap home-principle">
        <div>
          <h2 className="home-h2">Elle aide à trouver.<br />Elle ne donne pas la réponse.</h2>
          <p className="home-p">
            Questions, indices progressifs, renvoi au texte ouvert. Si un élève demande « fais mon devoir », elle refuse gentiment et l'aide à démarrer.
          </p>
        </div>
        <div className="demo-chat" aria-label="Exemple d'échange avec l'assistant">
          <p className="bubble mine">Combien font 3/4 + 1/8 ?</p>
          <div className="hero-say">
            <Mascot mood="idle" size={46} />
            <p className="bubble line">Regarde d'abord les dénominateurs : 4 et 8. Sont-ils pareils ? Comment écrirais-tu 3/4 en huitièmes ?</p>
          </div>
          <p className="bubble mine">Ah… 6/8 !</p>
        </div>
      </section>

      <footer id="sources" className="home-wrap home-foot">
        <p style={{ maxWidth: "64ch" }}>
          Textes de <a href="https://fr.vikidia.org">Vikidia</a> (CC BY-SA 3.0) et <a href="https://fr.wikipedia.org">Wikipédia</a> (CC BY-SA 4.0), source et auteurs indiqués sur chaque page.
        </p>
        <span>Memora · Prototype pour le DIP, canton de Genève · © 2026</span>
      </footer>
    </div>
  );
}
