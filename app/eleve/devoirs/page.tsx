import Link from "next/link";
import { safeText } from "@/lib/moderation";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import Markdown from "@/components/Markdown";
import { sharesForStudent } from "@/lib/shares";
import { cookies } from "next/headers";
import MarkSeen from "@/components/MarkSeen";
import { seenCookie } from "@/components/Shell";
import { resultOf, whoKey } from "@/lib/quiz";

const fmt = (iso: string) => new Date(iso).toLocaleString("fr-CH", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });

export default async function DevoirsPage() {
  const user = await requireUser(["eleve"]);
  const shared = await sharesForStudent(user).catch(() => []);
  const lastSeen = decodeURIComponent((await cookies()).get(seenCookie(user.id))?.value ?? "");
  const isNew = (iso: string) => iso > lastSeen;
  const newCount = shared.filter((s) => isNew(s.publishAt)).length;
  const prim = user.level === "primaire";
  const examples = prim
    ? [
        { t: "Lire « Les volcans » et poser 2 questions à l'assistant", m: "Sciences · pour jeudi", link: "/lire/vikidia/Volcan" },
        { t: "Fiche : les fractions", m: "Mathématiques · pour lundi", link: "/lire/vikidia/Fraction" },
      ]
    : [
        { t: "Expliquer 3 causes de la révolution industrielle", m: "Histoire · pour jeudi", link: "/lire/vikidia/R%C3%A9volution%20industrielle" },
        { t: "Lire « Jean Calvin » et préparer 3 questions", m: "Histoire · pour lundi", link: "/lire/vikidia/Jean%20Calvin" },
      ];
  const total = shared.length + examples.length;
  // Quiz déjà faits : on affiche la note au lieu du bouton
  const scores = new Map<string, string>();
  await Promise.all(
    shared
      .filter((s) => s.kind === "quiz")
      .map(async (s) => {
        const r = await resultOf(s.id, whoKey(s.id, user.id, !!s.anonymous)).catch(() => null);
        if (r) scores.set(s.id, `${r.score} / ${r.total}`);
      }),
  );
  return (
    <Shell user={user} active="/eleve/devoirs">
      <h1>Mes devoirs</h1>
      <MarkSeen cookieName={seenCookie(user.id)} />
      <section className="card stack todo">
        <div className="row between">
          <h2 style={{ fontSize: 22 }}>À faire <span className="small muted">({total})</span></h2>
          {newCount > 0 && <span className="new-pill">{newCount === 1 ? "1 nouveau" : `${newCount} nouveaux`}</span>}
        </div>
        <ul className="todo-list">
          {shared.map((s) => (
            <li key={s.id} className={isNew(s.publishAt) ? "todo-item is-new" : "todo-item"}>
              <div className="todo-head">
                <div className="grow">
                  <div className="row" style={{ gap: 8 }}>
                    {isNew(s.publishAt) && <span className="new-pill">Nouveau</span>}
                    <strong>{s.kind === "livre" ? "Livre à lire" : s.kind === "quiz" ? "Quiz" : "Activité"} · {s.title}</strong>
                  </div>
                  <p className="small muted">{s.teacherName} · {fmt(s.publishAt)}</p>
                  {s.dueAt && <DueLine iso={s.dueAt} />}
                </div>
                {s.kind === "quiz" && (
                  scores.has(s.id) ? (
                    <a href={`/eleve/quiz/${s.id}`} className="btn ghost sm">Fait · {scores.get(s.id)}</a>
                  ) : (
                    <a href={`/eleve/quiz/${s.id}`} className="btn sm">Faire le quiz</a>
                  )
                )}
                {s.kind === "livre" && s.book && (
                  <a href={`/lire/${s.book.source}/${encodeURIComponent(s.book.page)}`} className="btn sm">Ouvrir le livre</a>
                )}
              </div>
              {safeText(s.note) && <p className="todo-note">« {safeText(s.note)} »</p>}
              {s.kind === "activite" && safeText(s.content) && (
                <details>
                  <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--primary)" }}>Voir l'activité</summary>
                  <div style={{ marginTop: 10 }}><Markdown text={s.content ?? ""} /></div>
                </details>
              )}
            </li>
          ))}
          {examples.map((d) => (
            <li key={d.t} className="todo-item">
              <div className="todo-head">
                <div className="grow">
                  <strong>{d.t}</strong>
                  <p className="small muted">{d.m} · exemple</p>
                </div>
                <Link href={d.link} className="btn sm">Ouvrir</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <p className="small muted">Les nouveaux devoirs apparaissent ici automatiquement, sans recharger la page.</p>
    </Shell>
  );
}

/** « À rendre pour… » avec un badge : en retard, aujourd'hui, demain, bientôt. */
function DueLine({ iso }: { iso: string }) {
  const due = new Date(iso);
  const hours = (due.getTime() - Date.now()) / 3_600_000;
  const day = (d: Date) => d.toLocaleDateString("fr-CA", { timeZone: "Europe/Zurich" });
  const today = day(new Date());
  const tomorrow = day(new Date(Date.now() + 86_400_000));
  const status =
    hours < 0 ? { t: "En retard", c: "late" } : day(due) === today ? { t: "Aujourd'hui", c: "soon" } : day(due) === tomorrow ? { t: "Demain", c: "soon" } : hours < 24 * 7 ? { t: "Cette semaine", c: "week" } : null;
  return (
    <p className="due-line">
      <span>À rendre {fmt(iso)}</span>
      {status && <span className={`due-badge ${status.c}`}>{status.t}</span>}
    </p>
  );
}
