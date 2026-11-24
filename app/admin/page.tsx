import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { USERS } from "@/lib/users";
import { CATALOG } from "@/lib/catalog";
import { aiModel } from "@/lib/ai";

const ROLE: Record<string, string> = { eleve: "Élève", enseignant: "Enseignant·e", parent: "Parent", admin: "Administrateur" };

export default async function AdminPage() {
  const user = await requireUser(["admin"]);
  const aiReady = !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL);
  return (
    <Shell user={user} active="/admin">
      <h1>Administration</h1>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>État de la plateforme</h2>
        <div className="grid">
          <div className="soft"><strong>Assistant IA</strong><p className="small muted">Modèle : {aiModel()} via Vercel AI Gateway · {aiReady ? "configuré" : "clé manquante"}</p></div>
          <div className="soft"><strong>Bibliothèque</strong><p className="small muted">{CATALOG.length} ressources sélectionnées + recherche Vikidia et Wikipédia</p></div>
          <div className="soft"><strong>Comptes</strong><p className="small muted">{Object.keys(USERS).length} comptes de démonstration</p></div>
        </div>
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Utilisateurs</h2>
        <div className="scroll-x">
          <table className="data" style={{ minWidth: 520 }}>
            <thead><tr><th>Identifiant</th><th>Nom</th><th>Rôle</th><th>Rattachement</th></tr></thead>
            <tbody>
              {Object.entries(USERS).map(([id, u]) => (
                <tr key={id}><td><code>{id}</code></td><td>{u.name}</td><td>{ROLE[u.role]}</td><td>{u.classLabel ?? (u.childId ? `Parent de ${USERS[u.childId]?.name}` : "—")}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Droits par rôle</h2>
        <p><strong>Élève :</strong> sa bibliothèque, ses devoirs, l'assistant IA.</p>
        <p><strong>Enseignant :</strong> ses classes, la création d'activités, la bibliothèque complète.</p>
        <p><strong>Parent :</strong> lecture seule sur le suivi de son enfant.</p>
        <p><strong>Administrateur :</strong> utilisateurs, accès, ressources et sécurité.</p>
      </section>
    </Shell>
  );
}
