import { listJson, putJson, delJson } from "./store";
import type { User } from "./users";

/**
 * Agenda des enseignants : entrées ajoutées à la main dans le calendrier
 * (échéance, événement, rappel), personnelles ou partagées avec une classe.
 */
export type AgendaNote = {
  id: string;
  title: string;
  details?: string;
  date: string; // AAAA-MM-JJ
  time?: string; // HH:MM (facultatif : toute la journée)
  category: "echeance" | "evenement" | "rappel";
  visibility: "perso" | "classe";
  classId?: string; // si partagé
  classLabel?: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
};

export const CATEGORY = { echeance: "Échéance", evenement: "Événement", rappel: "Rappel" } as const;

const PREFIX = "agenda/";
const readAll = () => listJson<AgendaNote>(PREFIX);
export const saveNote = (n: AgendaNote) => putJson(`${PREFIX}${n.id}.json`, n);
export const deleteNote = (id: string) => delJson(`${PREFIX}${id}.json`);

export async function getNote(id: string) {
  return (await readAll()).find((n) => n.id === id) ?? null;
}

/** Ce que voit un enseignant : ses propres entrées (l'admin voit tout). */
export async function notesByTeacher(user: User) {
  return (await readAll()).filter((n) => user.role === "admin" || n.teacherId === user.id);
}

/** Ce que voit un élève (ou le parent pour son enfant) : les entrées partagées avec sa classe. */
export async function notesForClass(classId?: string) {
  if (!classId) return [];
  return (await readAll()).filter((n) => n.visibility === "classe" && n.classId === classId);
}
