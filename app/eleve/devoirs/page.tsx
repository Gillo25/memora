import Link from "next/link";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";

export default async function DevoirsPage() {
  const user = await requireUser(["eleve"]);
  const prim = user.level === "primaire";
  const items = prim
    ? [
        { t: "Lire « Les volcans » et poser 2 questions à l'assistant", m: "Sciences · pour jeudi", link: "/lire/vikidia/Volcan", s: "À faire" },
        { t: "Fiche : les fractions", m: "Mathématiques · pour lundi", link: "/lire/vikidia/Fraction", s: "À faire" },
      ]
    : [
        { t: "Expliquer 3 causes de la révolution industrielle", m: "Histoire · pour jeudi", link: "/lire/vikidia/R%C3%A9volution%20industrielle", s: "À faire" },
        { t: "Lire « Jean Calvin » et préparer 3 questions", m: "Histoire · pour lundi", link: "/lire/vikidia/Jean%20Calvin", s: "À faire" },
      ];
  return (
    <Shell user={user} active="/eleve/devoirs">
      <h1>Mes devoirs</h1>
      <p className="info">Version de démonstration : les devoirs sont des exemples. La remise en ligne et la correction seront branchées dans la prochaine étape (base de données).</p>
      <section className="card stack">
        {items.map((d) => (
          <div key={d.t} className="row between" style={{ borderTop: "1px solid #eef2f7", paddingTop: 12 }}>
            <div>
              <strong>{d.t}</strong>
              <p className="small muted">{d.m}</p>
            </div>
            <div className="row">
              <span className="badge" style={{ background: "var(--warn-bg)", color: "var(--warn-ink)" }}>{d.s}</span>
              <Link href={d.link} className="btn sm">Ouvrir la ressource</Link>
            </div>
          </div>
        ))}
      </section>
    </Shell>
  );
}
