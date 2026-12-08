import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { getAccount } from "@/lib/directory";
import Link from "next/link";
import { contactsFor, unreadTotal } from "@/lib/messages";

export default async function ParentPage() {
  const user = await requireUser(["parent"]);
  const child = user.childId ? await getAccount(user.childId) : undefined;
  const [teacher] = await contactsFor(user).catch(() => []);
  const unread = await unreadTotal(user);
  const subjects = [
    { n: "Français", p: 82 },
    { n: "Sciences", p: 70 },
    { n: "Mathématiques", p: 52 },
  ];
  return (
    <Shell user={user} active="/parent">
      <div>
        <h1>Suivi de {child?.name.split(" ")[0] ?? "mon enfant"}</h1>
        <p className="muted">{child?.classLabel}</p>
      </div>
      {teacher && (
        <section className="card contact-card">
          <div className="stack" style={{ gap: 2 }}>
            <strong>Une question pour {teacher.otherName} ?</strong>
            <span className="small muted">Écrivez-lui directement dans Memora, sans échanger de numéro personnel. Réponse en direct quand elle est connectée.</span>
          </div>
          <Link href="/messages" className="btn">
            💬 Contacter l'enseignant·e{unread ? ` (${unread})` : ""}
          </Link>
        </section>
      )}
      <p className="info">Données d'exemple : le suivi réel sera alimenté par l'activité de l'élève dans la prochaine étape.</p>
      <div className="reader">
        <section className="card stack" style={{ flex: "1 1 340px" }}>
          <h2 style={{ fontSize: 21 }}>Points forts et difficultés</h2>
          {subjects.map((s) => (
            <div key={s.n} className="stack" style={{ gap: 6 }}>
              <div className="row between"><strong>{s.n}</strong><span className="small muted">{s.p < 55 ? "À renforcer" : s.p < 75 ? "En progrès" : "Point fort"}</span></div>
              <div className="bar"><span style={{ width: `${s.p}%`, background: s.p < 55 ? "#d97706" : undefined }} /></div>
            </div>
          ))}
          <div className="warn"><strong>À accompagner :</strong> mathématiques, les fractions.</div>
        </section>
        <section className="card stack" style={{ flex: "1 1 340px" }}>
          <h2 style={{ fontSize: 21 }}>Commentaires de l'enseignante</h2>
          <div className="soft"><span className="small muted">Mme Rochat · lundi</span><p>Léa participe très bien. Je lui ai recommandé « Les fractions » dans sa bibliothèque Memora.</p></div>
          <h2 style={{ fontSize: 21 }}>Devoirs</h2>
          <div className="row between"><span>Lire « Les volcans »</span><span className="badge" style={{ background: "var(--warn-bg)", color: "var(--warn-ink)" }}>À faire</span></div>
          <div className="row between"><span>Fiche : les fractions</span><span className="badge" style={{ background: "var(--warn-bg)", color: "var(--warn-ink)" }}>À faire</span></div>
        </section>
      </div>
    </Shell>
  );
}
