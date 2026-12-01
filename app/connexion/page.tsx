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
    <>
      <header className="topbar">
        <div className="wrap">
          <Link href="/" className="brand"><img src="/logo-m.webp" alt="" /><span>Memora</span></Link>
          <Link href="/" style={{ color: "var(--body)", textDecoration: "none" }}>← Accueil</Link>
        </div>
      </header>
      <main className="wrap" style={{ padding: "48px 24px", display: "flex", flexWrap: "wrap", gap: 32, alignItems: "flex-start", justifyContent: "center" }}>
        <section className="card stack" style={{ flex: "1 1 360px", maxWidth: 460 }}>
          <h1 style={{ fontSize: 34 }}>Connexion</h1>
          <p className="muted">Les élèves reçoivent leur identifiant et leur mot de passe de leur enseignant·e.</p>
          {expire && <p className="info" role="status">Tu as été déconnecté après 30 minutes sans activité. Reconnecte-toi pour continuer.</p>}
          <LoginForm />
        </section>
        <section id="demo" className="card stack" style={{ flex: "1 1 320px", maxWidth: 460 }}>
          <h2 style={{ fontSize: 22 }}>Comptes de démonstration</h2>
          <p className="small muted">Mot de passe pour tous : <strong>memora2026</strong></p>
          <p className="small muted">Ou entrez directement dans un espace :</p>
          <form action={demoLogin} className="stack" style={{ gap: 8 }}>
            {[
              ["lea", "Élève primaire (6P)"],
              ["noah", "Élève du CO (10e)"],
              ["rochat", "Enseignante (6P)"],
              ["favre", "Enseignant (10e)"],
              ["dubois", "Parent de Léa"],
              ["admin", "Administrateur"],
            ].map(([id, label]) => (
              <button key={id} type="submit" name="compte" value={id} className="btn ghost" style={{ justifyContent: "space-between" }}>
                <span>{label}</span>
                <code>{id}</code>
              </button>
            ))}
          </form>
        </section>
      </main>
    </>
  );
}
