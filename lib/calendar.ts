import { sharesByTeacher, sharesForStudent, type Share } from "./shares";
import { getAccount } from "./directory";
import { notesByTeacher, notesForClass, CATEGORY, type AgendaNote } from "./agenda";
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
  type: "debut" | "fin" | "perso" | "classe";
  kind: Share["kind"] | "agenda";
  label?: string; // texte de la pastille (entrées d'agenda)
  hour?: string; // heure affichée (entrées d'agenda ; absente = toute la journée)
  noteId?: string; // entrée d'agenda supprimable par son auteur
  details?: string;
  deadline?: boolean; // compte dans « Prochaines échéances »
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

function noteEvent(n: AgendaNote, forTeacher: boolean, own: boolean): CalEvent {
  const who = forTeacher ? (n.visibility === "classe" ? `Visible par tout le monde · classe ${n.classLabel ?? ""}`.trim() : "Visible par moi") : `Classe · ${n.teacherName}`;
  return {
    id: `note-${n.id}`,
    day: n.date,
    at: `${n.date}T${n.time ?? "00:00"}`,
    type: n.visibility,
    kind: "agenda",
    label: CATEGORY[n.category],
    hour: n.time,
    title: n.title,
    details: n.details,
    detail: forTeacher && n.teacherName && !own ? `${who} · ${n.teacherName}` : who,
    noteId: own ? n.id : undefined,
    deadline: n.category === "echeance",
  };
}

export async function eventsFor(user: User): Promise<CalEvent[]> {
  let shares: Share[] = [];
  let notes: CalEvent[] = [];
  const forTeacher = user.role === "enseignant" || user.role === "admin";
  if (user.role === "eleve") {
    shares = await sharesForStudent(user);
    notes = (await notesForClass(user.classId)).map((n) => noteEvent(n, false, false));
  } else if (user.role === "parent") {
    const child = user.childId ? await getAccount(user.childId) : null;
    shares = child ? await sharesForStudent(child) : [];
    notes = (await notesForClass(child?.classId)).map((n) => noteEvent(n, false, false));
  } else {
    shares = await sharesByTeacher(user); // enseignant : les siens ; admin : tous
    notes = (await notesByTeacher(user)).map((n) => noteEvent(n, true, n.teacherId === user.id || user.role === "admin"));
  }

  return [...notes, ...shares.flatMap((s) => {
    const detail = `${KIND[s.kind]}${forTeacher ? ` · ${s.targetLabel}` : ` · ${s.teacherName}`}`;
    const href = link(user, s);
    const out: CalEvent[] = [{ id: `${s.id}-d`, day: dayKey(s.publishAt), at: s.publishAt, type: "debut", kind: s.kind, title: s.title, detail, href }];
    if (s.dueAt) out.push({ id: `${s.id}-f`, day: dayKey(s.dueAt), at: s.dueAt, type: "fin", kind: s.kind, title: s.title, detail, href, deadline: true });
    return out;
  })];
}
