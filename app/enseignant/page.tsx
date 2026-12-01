import Link from "next/link";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import ShareList from "@/components/ShareList";
import { sharesByTeacher, persistent } from "@/lib/shares";

const STUDENTS = [
  { n: "Noah M.", p: 74, d: "Causes et conséquences", h: "Remis" },
  { n: "Elias K.", p: 48, d: "Lecture de documents", h: "À faire" },
  { n: "Sofia R.", p: 91, d: "—", h: "Remis" },
  { n: "Lina B.", p: 63, d: "Chronologie", h: "En retard" },
  { n: "Tom G.", p: 80, d: "—", h: "Remis" },
];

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
      <p className="info">Le suivi des élèves ci-dessous est un exemple. La création d'activités avec l'IA et la bibliothèque fonctionnent réellement.</p>
      <section className="card stack">
        <h2>Progression et difficultés</h2>
        <div className="scroll-x">
          <table className="data" style={{ minWidth: 560 }}>
            <thead><tr><th>Élève</th><th>Progression</th><th>Difficulté repérée</th><th>Devoir en cours</th></tr></thead>
            <tbody>
              {STUDENTS.map((s) => (
                <tr key={s.n}>
                  <td><strong>{s.n}</strong></td>
                  <td><div className="row" style={{ flexWrap: "nowrap", gap: 8 }}><div className="bar" style={{ width: 100 }}><span style={{ width: `${s.p}%`, background: s.p < 55 ? "#d97706" : undefined }} /></div>{s.p} %</div></td>
                  <td>{s.d}</td>
                  <td>{s.h}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Shell>
  );
}
