import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { CATALOG } from "@/lib/catalog";
import { aiModel } from "@/lib/ai";
import { allAccounts, allClasses } from "@/lib/directory";
import { persistent } from "@/lib/store";
import AdminPanel from "./AdminPanel";

export default async function AdminPage() {
  const user = await requireUser(["admin"]);
  const [accounts, classes] = await Promise.all([allAccounts(), allClasses()]);
  const count = (r: string) => accounts.filter((a) => a.role === r && a.active).length;
  return (
    <Shell user={user} active="/admin">
      <div className="stack" style={{ gap: 6 }}>
        <h1>Administration</h1>
        <p className="muted">Comptes, classes, accès et mots de passe.</p>
      </div>
      {!persistent && <p className="warn">Stockage durable non configuré : les comptes créés sont temporaires.</p>}
      <div className="stats">
        <div className="soft"><strong style={{ fontSize: 26 }}>{count("eleve")}</strong><p className="small muted">élèves actifs</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{count("enseignant")}</strong><p className="small muted">enseignant·es</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{count("parent")}</strong><p className="small muted">parents</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{classes.length}</strong><p className="small muted">classes</p></div>
      </div>
      <AdminPanel meId={user.id} />
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Plateforme</h2>
        <p className="small muted">Bibliothèque : {CATALOG.length} ressources + recherche Vikidia et Wikipédia · Assistant IA : {aiModel()} via Vercel AI Gateway.</p>
        <p className="small muted"><strong>Droits :</strong> élève (bibliothèque, devoirs, assistant) · enseignant (sa classe, partages, création d'activités) · parent (suivi de son enfant, messagerie avec l'enseignant·e) · administrateur (comptes, classes, accès, modération des messages).</p>
      </section>
    </Shell>
  );
}
