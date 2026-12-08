import type { Source } from "./sources";
import type { User } from "./users";
import type { Quiz } from "./quiz";

/** Ce qu'un enseignant partage : une activité créée (avec ou sans l'IA) ou un livre de la bibliothèque. */
export type Share = {
  id: string;
  kind: "activite" | "livre" | "quiz";
  title: string;
  content?: string; // activité (Markdown)
  quiz?: Quiz; // quiz interactif (avec les bonnes réponses : jamais envoyé tel quel à l'élève)
  anonymous?: boolean; // quiz : l'enseignant ne voit pas qui a répondu quoi
  book?: { source: Source; page: string; title: string; subject: string };
  target: { type: "classe"; classId: string } | { type: "eleve"; userId: string };
  targetLabel: string;
  note?: string;
  teacherId: string;
  teacherName: string;
  publishAt: string; // ISO : date de début, à partir de laquelle les élèves le voient
  dueAt?: string; // ISO : date de fin (à rendre / à faire pour), facultative
  createdAt: string;
};

import { listJson, putJson, delJson, persistent } from "./store";
export { persistent };

const PREFIX = "partages/";
const readAll = () => listJson<Share>(PREFIX);
export const saveShare = (share: Share) => putJson(`${PREFIX}${share.id}.json`, share);
export const deleteShare = (id: string) => delJson(`${PREFIX}${id}.json`);

const byDate = (a: Share, b: Share) => b.publishAt.localeCompare(a.publishAt);

/** Partages envoyés ou programmés par un enseignant (tout pour l'admin). */
export async function sharesByTeacher(user: User) {
  const all = await readAll();
  return all.filter((s) => user.role === "admin" || s.teacherId === user.id).sort(byDate);
}

/** Ce qu'un élève voit : partages pour sa classe ou pour lui, dont la date est arrivée. */
export async function sharesForStudent(user: User) {
  const now = new Date().toISOString();
  const all = await readAll();
  return all
    .filter((s) => s.publishAt <= now)
    .filter((s) => (s.target.type === "classe" ? s.target.classId === user.classId : s.target.userId === user.id))
    .sort(byDate);
}

export async function getShare(id: string) {
  return (await readAll()).find((s) => s.id === id) ?? null;
}
