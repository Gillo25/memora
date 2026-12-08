import { sharesByTeacher, sharesForStudent, type Share } from "./shares";
import { getAccount } from "./directory";
import type { User } from "./users";

/**
 * Calendrier : les dates de début et de fin des partages (livres, activités, quiz),
 * selon ce que chaque rôle a le droit de voir.
 */
export const TZ = "Europe/Zurich";

/** Jour au format AAAA-MM-JJ, à l'heure de Genève. */
export const dayKey = (d: Date | string) => new Date(d).toLocaleDateString("fr-CA", { timeZone: TZ });

export type CalEvent = {
  id: string;
  day: string;
  at: string;
  type: "debut" | "fin";
  kind: Share["kind"];
  title: string;
  detail: string;
  href?: string;
};

const KIND = { livre: "Livre", activite: "Activité", quiz: "Quiz" } as const;

function link(user: User, s: Share) {
  if (user.role === "eleve") {
    if (s.kind === "quiz") return `/eleve/quiz/${s.id}`;
    if (s.kind === "livre" && s.book) return `/lire/${s.book.source}/${encodeURIComponent(s.book.page)}`;
    return "/eleve/devoirs";
  }
  if (user.role === "enseignant" || user.role === "admin") return s.kind === "quiz" ? `/enseignant/partages/${s.id}` : "/enseignant/partages";
  return undefined;
}

export async function eventsFor(user: User): Promise<CalEvent[]> {
  let shares: Share[] = [];
  if (user.role === "eleve") shares = await sharesForStudent(user);
  else if (user.role === "parent") {
    const child = user.childId ? await getAccount(user.childId) : null;
    shares = child ? await sharesForStudent(child) : [];
  } else shares = await sharesByTeacher(user); // enseignant : les siens ; admin : tous

  const forTeacher = user.role === "enseignant" || user.role === "admin";
  return shares.flatMap((s) => {
    const detail = `${KIND[s.kind]}${forTeacher ? ` · ${s.targetLabel}` : ` · ${s.teacherName}`}`;
    const href = link(user, s);
    const out: CalEvent[] = [{ id: `${s.id}-d`, day: dayKey(s.publishAt), at: s.publishAt, type: "debut", kind: s.kind, title: s.title, detail, href }];
    if (s.dueAt) out.push({ id: `${s.id}-f`, day: dayKey(s.dueAt), at: s.dueAt, type: "fin", kind: s.kind, title: s.title, detail, href });
    return out;
  });
}
