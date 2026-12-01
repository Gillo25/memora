import Link from "next/link";
import Shell from "@/components/Shell";
import ShareList from "@/components/ShareList";
import { requireUser } from "@/lib/session";
import { sharesByTeacher, persistent } from "@/lib/shares";

export default async function PartagesPage() {
  const user = await requireUser(["enseignant", "admin"]);
  const shares = await sharesByTeacher(user).catch(() => []);
  const now = new Date().toISOString();
  const planned = shares.filter((s) => s.publishAt > now).sort((a, b) => a.publishAt.localeCompare(b.publishAt));
  const sent = shares.filter((s) => s.publishAt <= now);
  const books = shares.filter((s) => s.kind === "livre").length;
  return (
    <Shell user={user} active="/enseignant/partages">
      <div className="row between">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Mes partages</h1>
          <p className="muted">Ce que vous avez partagé, avec qui, et quand les élèves le voient.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/enseignant/bibliotheque" className="btn ghost">Partager un livre</Link>
          <Link href="/enseignant/creer" className="btn">Partager une activité</Link>
        </div>
      </div>
      {!persistent && <p className="warn">Mode démo : les partages sont gardés temporairement et peuvent disparaître. Un stockage durable doit être activé sur Vercel.</p>}
      <div className="stats">
        <div className="soft"><strong style={{ fontSize: 26 }}>{shares.length}</strong><p className="small muted">partages au total</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{planned.length}</strong><p className="small muted">programmés</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{books} / {shares.length - books}</strong><p className="small muted">livres / activités</p></div>
      </div>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Programmés</h2>
        <ShareList shares={planned} empty="Aucun partage programmé." />
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Déjà envoyés</h2>
        <ShareList shares={sent} empty="Rien d'envoyé pour l'instant." />
      </section>
    </Shell>
  );
}
