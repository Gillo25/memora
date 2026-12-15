import Link from "next/link";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import ShareList from "@/components/ShareList";
import ClassProgress from "@/components/ClassProgress";
import { sharesByTeacher, persistent } from "@/lib/shares";

export default async function EnseignantPage() {
  const user = await requireUser(["enseignant"]);
  const shares = await sharesByTeacher(user).catch(() => []);
  return (
    <Shell user={user} active="/enseignant">
      <div className="row between">
        <div>
          <h1>Ma classe · {user.classLabel}</h1>
          <p className="muted">{user.name}</p>
        </div>
        <Link href="/enseignant/creer" className="btn">Créer une activité avec l'IA</Link>
      </div>
      <section className="card stack">
        <div className="row between">
          <h2>Mes partages</h2>
          <div className="row" style={{ gap: 8 }}>
            <Link href="/enseignant/bibliotheque" className="btn ghost sm">Partager un livre</Link>
            <Link href="/enseignant/creer" className="btn ghost sm">Partager une activité</Link>
          </div>
        </div>
        {!persistent && <p className="small muted">Mode démo : les partages sont gardés temporairement sur le serveur.</p>}
        <ShareList shares={shares} />
      </section>
      <p className="info">Le suivi des élèves ci-dessous utilise des données d'exemple : cliquez sur une question ou un élève pour voir le détail. La création d'activités avec l'IA et la bibliothèque fonctionnent réellement.</p>
      <ClassProgress />
    </Shell>
  );
}
