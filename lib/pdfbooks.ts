import { listJson, putJson, delJson, persistent, redis, redisMany } from "./store";
import type { User } from "./users";
export { persistent };

/** Livre scanné en PDF par un enseignant, visible seulement par une de ses classes. */
export type PdfBook = {
  id: string;
  title: string;
  subject: string;
  note?: string;
  classId: string;
  classLabel: string;
  teacherId: string;
  teacherName: string;
  fileId: string; // identifiant du fichier (en morceaux dans le stockage)
  parts: number;
  size: number;
  createdAt: string;
};

export const PDF_MAX_MB = 20;
export const PDF_MAX_BYTES = PDF_MAX_MB * 1024 * 1024;
/** Taille d'un morceau envoyé (sous la limite de 4,5 Mo par requête de Vercel). */
export const PDF_PART_BYTES = 3 * 1024 * 1024;
const PREFIX = "livres-pdf/infos/";

const byDate = (a: PdfBook, b: PdfBook) => b.createdAt.localeCompare(a.createdAt);
const readAll = () => listJson<PdfBook>(PREFIX);

export const savePdfBook = (b: PdfBook) => putJson(`${PREFIX}${b.id}.json`, b);

export async function getPdfBook(id: string) {
  return (await readAll()).find((b) => b.id === id) ?? null;
}

/** Livres envoyés par l'enseignant (tous pour l'admin). */
export async function pdfBooksByTeacher(user: User) {
  return (await readAll()).filter((b) => user.role === "admin" || b.teacherId === user.id).sort(byDate);
}

/** Livres de la classe de l'élève. */
export async function pdfBooksForStudent(user: User) {
  if (!user.classId) return [];
  return (await readAll()).filter((b) => b.classId === user.classId).sort(byDate);
}

/** Qui peut ouvrir ce livre : l'enseignant qui l'a envoyé, l'admin, les élèves de la classe. */
export function canOpen(user: User, b: PdfBook) {
  return user.role === "admin" || b.teacherId === user.id || (user.role === "eleve" && user.classId === b.classId);
}

// ---- Fichier PDF découpé en morceaux (base64) ----
const memory: Map<string, string> = ((globalThis as { __memoraPdf?: Map<string, string> }).__memoraPdf ??= new Map());
const partKey = (fileId: string, n: number) => `memora:pdf:${fileId}:${n}`;
const PENDING_TTL = 2 * 60 * 60; // un envoi abandonné disparaît après 2 h

/** Enregistre un morceau (temporaire tant que le livre n'est pas validé). */
export async function savePart(fileId: string, n: number, bytes: Uint8Array) {
  const b64 = Buffer.from(bytes).toString("base64");
  if (!persistent) return void memory.set(partKey(fileId, n), b64);
  await redis(["SET", partKey(fileId, n), b64, "EX", PENDING_TTL]);
}

/** Vérifie que tous les morceaux sont là, les rend permanents, et renvoie la taille réelle. */
export async function commitParts(fileId: string, parts: number) {
  const keys = Array.from({ length: parts }, (_, n) => partKey(fileId, n));
  if (!persistent) {
    if (!keys.every((k) => memory.has(k))) return null;
    return keys.reduce((t, k) => t + Buffer.from(memory.get(k)!, "base64").length, 0);
  }
  const lens = (await redisMany(keys.map((k) => ["STRLEN", k]))) as number[];
  if (lens.some((l) => !l)) return null;
  await redisMany(keys.map((k) => ["PERSIST", k]));
  return lens.reduce((t, l) => t + Math.floor((l * 3) / 4), 0);
}

async function dropParts(fileId: string, parts: number) {
  const keys = Array.from({ length: parts }, (_, n) => partKey(fileId, n));
  if (!persistent) return keys.forEach((k) => memory.delete(k));
  await redis(["DEL", ...keys]);
}

/** Renvoie le PDF morceau par morceau (le serveur ne garde jamais tout le fichier en mémoire). */
export function streamFile(b: PdfBook) {
  let n = 0;
  return new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      if (n >= b.parts) return ctrl.close();
      const key = partKey(b.fileId, n++);
      const b64 = persistent ? await redis<string | null>(["GET", key]) : memory.get(key) ?? null;
      if (!b64) return ctrl.error(new Error("Morceau manquant"));
      ctrl.enqueue(new Uint8Array(Buffer.from(b64, "base64")));
    },
  });
}

export async function deletePdfBook(b: PdfBook) {
  await dropParts(b.fileId, b.parts).catch(() => {});
  await delJson(`${PREFIX}${b.id}.json`);
}
