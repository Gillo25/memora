import Link from "next/link";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { dayKey, eventsFor, TZ, type CalEvent } from "@/lib/calendar";
import { classesFor } from "@/lib/directory";
import AgendaForm, { DeleteNote } from "@/components/AgendaForm";

export const dynamic = "force-dynamic";

const WEEK = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const chip = (e: CalEvent) => (e.type === "fin" ? "À rendre" : e.type === "debut" ? "Début" : e.label ?? "");
const when = (e: CalEvent) => (e.kind === "agenda" ? e.hour ?? "Toute la journée" : time(e.at));
const longDay = (k: string) =>
  cap(new Date(`${k}T12:00:00Z`).toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(",", ""));

/** Calendrier mensuel : le jour actuel, et les débuts / fins des livres, activités et quiz. */
export default async function CalendrierPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const user = await requireUser();
  const { m, d } = await searchParams;
  const today = dayKey(new Date());
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(d ?? "") ? d! : today;
  const [y, mo] = (/^\d{4}-\d{2}$/.test(m ?? "") ? m! : selected.slice(0, 7)).split("-").map(Number);
  const month = mo - 1;

  const events = await eventsFor(user).catch(() => [] as CalEvent[]);
  const byDay = new Map<string, CalEvent[]>();
  for (const e of events.sort((a, b) => a.at.localeCompare(b.at))) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);

  // Grille : semaines du lundi au dimanche
  const first = new Date(Date.UTC(y, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => key(y, month, i + 1))];
  while (cells.length % 7) cells.push(null);

  const prev = month === 0 ? `${y - 1}-12` : `${y}-${pad(month)}`;
  const next = month === 11 ? `${y + 1}-01` : `${y}-${pad(month + 2)}`;
  const title = first.toLocaleDateString("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" });
  const dayEvents = byDay.get(selected) ?? [];
  const upcoming = events.filter((e) => e.deadline && e.day >= today).sort((a, b) => a.day.localeCompare(b.day) || a.at.localeCompare(b.at)).slice(0, 6);
  const isTeacher = user.role === "enseignant" || user.role === "admin";
  const classes = isTeacher ? (await classesFor(user).catch(() => [])).map((c) => ({ id: c.id, label: c.label })) : [];

  return (
    <Shell user={user} active="/calendrier">
      <div className="stack" style={{ gap: 4 }}>
        <span className="kicker">Aujourd'hui</span>
        <h1 style={{ marginTop: 6 }}>{longDay(today)}</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          {isTeacher
            ? "Vos partages (début et date à rendre) et vos propres entrées : visibles par vous seul ou par tout le monde."
            : user.role === "parent"
              ? "Les livres, activités et quiz donnés à votre enfant, avec leur date de fin."
              : "Tes livres, activités et quiz, le jour où ils sont à rendre, et les dates données par ton enseignant·e."}
        </p>
      </div>

      <div className="cal-layout">
        <section className="card cal">
          <div className="cal-head">
            <Link href={`/calendrier?m=${prev}&d=${selected}`} className="btn ghost sm" aria-label="Mois précédent">←</Link>
            <h2>{cap(title)}</h2>
            <Link href={`/calendrier?m=${next}&d=${selected}`} className="btn ghost sm" aria-label="Mois suivant">→</Link>
          </div>
          {today.slice(0, 7) !== `${y}-${pad(month + 1)}` && (
            <Link href="/calendrier" className="small" style={{ fontWeight: 700 }}>Revenir à aujourd'hui</Link>
          )}
          <div className="cal-grid" role="grid" aria-label={`Calendrier ${title}`}>
            {WEEK.map((w) => <span key={w} className="cal-wd" role="columnheader">{w}</span>)}
            {cells.map((k, i) =>
              k ? (
                <Link
                  key={k}
                  href={`/calendrier?m=${y}-${pad(month + 1)}&d=${k}`}
                  className={`cal-day${k === today ? " today" : ""}${k === selected ? " selected" : ""}${i % 7 > 4 ? " weekend" : ""}`}
                  aria-current={k === today ? "date" : undefined}
                  aria-label={`${longDay(k)}${byDay.get(k)?.length ? `, ${byDay.get(k)!.length} élément(s)` : ""}`}
                >
                  <span className="cal-num">{Number(k.slice(8))}</span>
                  <span className="cal-events">
                    {(byDay.get(k) ?? []).slice(0, 2).map((e) => (
                      <span key={e.id} className={`cal-chip ${e.type}`}>{chip(e)} · {e.title}</span>
                    ))}
                    {(byDay.get(k)?.length ?? 0) > 2 && <span className="cal-more">+{byDay.get(k)!.length - 2}</span>}
                  </span>
                  {!!byDay.get(k)?.length && <span className="cal-dot" aria-hidden="true" />}
                </Link>
              ) : (
                <span key={`v${i}`} className="cal-day empty" aria-hidden="true" />
              ),
            )}
          </div>
          <p className="small muted cal-legend">
            <span className="cal-chip debut">Début</span> le livre, l'activité ou le quiz est donné ·{" "}
            <span className="cal-chip fin">À rendre</span> date de fin ·{" "}
            {isTeacher ? (
              <>
                <span className="cal-chip perso">Moi</span> visible par moi · <span className="cal-chip classe">Tout le monde</span> visible par la classe et les parents
              </>
            ) : (
              <>
                <span className="cal-chip classe">Échéance</span> date donnée par l'enseignant·e
              </>
            )}
          </p>
        </section>

        <aside className="stack" style={{ gap: 16 }}>
          <section className="card stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 20 }}>{selected === today ? "Aujourd'hui" : longDay(selected)}</h2>
            {!dayEvents.length ? (
              <p className="muted small">Rien de prévu ce jour-là.</p>
            ) : (
              <ul className="cal-list">
                {dayEvents.map((e) => (
                  <li key={e.id}>
                    <span className={`cal-chip ${e.type}`}>{chip(e)} · {when(e)}</span>
                    {e.href ? <Link href={e.href}><strong>{e.title}</strong></Link> : <strong>{e.title}</strong>}
                    {e.details && <span className="small">{e.details}</span>}
                    <span className="small muted">{e.detail}</span>
                    {e.noteId && <DeleteNote id={e.noteId} />}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {isTeacher && (
            <section className="card stack" style={{ gap: 12 }} id="ajouter">
              <h2 style={{ fontSize: 20 }}>Ajouter au calendrier</h2>
              <AgendaForm defaultDate={selected} classes={classes} />
            </section>
          )}
          <section className="card stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 20 }}>Prochaines échéances</h2>
            {!upcoming.length ? (
              <p className="muted small">Aucune échéance à venir.</p>
            ) : (
              <ul className="cal-list">
                {upcoming.map((e) => (
                  <li key={e.id}>
                    <Link href={`/calendrier?m=${e.day.slice(0, 7)}&d=${e.day}`} className="small" style={{ fontWeight: 700 }}>
                      {e.day === today ? "Aujourd'hui" : longDay(e.day)} · {when(e)}
                    </Link>
                    {e.href ? <Link href={e.href}><strong>{e.title}</strong></Link> : <strong>{e.title}</strong>}
                    <span className="small muted">{e.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </Shell>
  );
}
