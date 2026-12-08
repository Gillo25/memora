import Link from "next/link";
import LoginForm from "./LoginForm";
import { redirect } from "next/navigation";
import { demoLogin } from "@/app/actions";
import { currentUser } from "@/lib/session";
import { homeFor } from "@/lib/users";

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ expire?: string }> }) {
  const { expire } = await searchParams;
  // Déjà connecté : pas besoin de se reconnecter.
  const user = await currentUser();
  if (user) redirect(homeFor(user));
  return (
    <div className="home">
      <header className="home-wrap" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 18, paddingBottom: 18 }}>
        <Link href="/" className="brand"><img src="/logo-m.webp" alt="" /><span>Memora</span></Link>
        <Link href="/" style={{ color: "var(--body)", textDecoration: "none", fontSize: 16 }}>← Accueil</Link>
      </header>
      <main className="home-wrap login-grid">
        <section className="card">
          <h1 className="login-h1">Connexion</h1>
          <p className="login-intro">Ton identifiant et ton mot de passe te sont donnés par ton enseignant·e.</p>
          {expire && <p className="info" role="status" style={{ marginBottom: 16 }}>Tu as été déconnecté après 30 minutes sans activité. Reconnecte-toi pour continuer.</p>}
          <LoginForm />
        </section>
        <section id="demo" style={{ padding: "8px 4px" }}>
          <h2 style={{ fontSize: 21, fontWeight: 700, letterSpacing: 0 }}>Comptes de démonstration</h2>
          <p style={{ fontSize: 15, margin: "8px 0 18px", color: "var(--muted)" }}>
            Mot de passe : <strong style={{ color: "var(--ink)" }}>memora2026</strong>, ou entrez directement :
          </p>
          <form action={demoLogin} className="stack" style={{ gap: 8 }}>
            {[
              ["lea", "Élève primaire (6P)"],
              ["noah", "Élève du CO (10e)"],
              ["rochat", "Enseignante (6P)"],
              ["favre", "Enseignant (10e)"],
              ["dubois", "Parent de Léa"],
              ["admin", "Administrateur"],
            ].map(([id, label]) => (
              <button key={id} type="submit" name="compte" value={id} className="demo-btn">
                <span>{label}</span>
                <code>{id}</code>
              </button>
            ))}
          </form>
        </section>
      </main>
    </div>
  );
}
