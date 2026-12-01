import Link from "next/link";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import Markdown from "@/components/Markdown";
import { sharesForStudent } from "@/lib/shares";
import { cookies } from "next/headers";
import MarkSeen from "@/components/MarkSeen";
import { seenCookie } from "@/components/Shell";

const fmt = (iso: string) => new Date(iso).toLocaleString("fr-CH", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });

export default async function DevoirsPage() {
  const user = await requireUser(["eleve"]);
  const shared = await sharesForStudent(user).catch(() => []);
  const lastSeen = decodeURIComponent((await cookies()).get(seenCookie(user.id))?.value ?? "");
  const isNew = (iso: string) => iso > lastSeen;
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
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>De la part de ton enseignant</h2>
        <MarkSeen cookieName={seenCookie(user.id)} hasNew={shared.some((s) => isNew(s.publishAt))} />
        {shared.length === 0 && <p className="muted">Rien de nouveau pour l'instant.</p>}
        {shared.map((s) => (
          <article key={s.id} className="soft stack" style={{ gap: 8 }}>
            <div className="row between">
              <strong>
                {isNew(s.publishAt) && <span className="badge new-badge">Nouveau</span>} {s.kind === "livre" ? "Livre à lire" : "Activité"} · {s.title}
              </strong>
              <span className="small muted">{s.teacherName} · {fmt(s.publishAt)}</span>
            </div>
            {s.note && <p className="info">« {s.note} »</p>}
            {s.kind === "livre" && s.book ? (
              <a href={`/lire/${s.book.source}/${encodeURIComponent(s.book.page)}`} className="btn sm" style={{ alignSelf: "flex-start" }}>Ouvrir le livre</a>
            ) : s.content ? (
              <details>
                <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--primary)" }}>Voir l'activité</summary>
                <div style={{ marginTop: 10 }}><Markdown text={s.content} /></div>
              </details>
            ) : null}
          </article>
        ))}
      </section>
      <p className="info">Exemples de devoirs (démonstration). La remise en ligne et la correction viendront dans une prochaine étape.</p>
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
