import { issueSignedToken, presignUrl, get, del, head } from "@vercel/blob";
import { listJson, putJson, delJson, persistent } from "./store";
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
  pathname: string; // fichier privé dans le stockage
  size: number;
  createdAt: string;
};

export const PDF_MAX_BYTES = 100 * 1024 * 1024; // 100 Mo
export const PDF_FOLDER = "livres-pdf/fichiers/";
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

export async function deletePdfBook(b: PdfBook) {
  await del(b.pathname).catch(() => {});
  await delJson(`${PREFIX}${b.id}.json`);
}

export async function fileExists(pathname: string) {
  try {
    return await head(pathname);
  } catch {
    return null;
  }
}

/** Lien temporaire (10 min) vers le fichier privé ; sinon on renvoie le contenu nous-mêmes. */
export async function openUrl(pathname: string) {
  try {
    const validUntil = Date.now() + 10 * 60 * 1000;
    const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
    const { presignedUrl } = await presignUrl(token, { operation: "get", pathname, access: "private", validUntil });
    return presignedUrl;
  } catch {
    return null;
  }
}

export async function streamFile(pathname: string) {
  return get(pathname, { access: "private" });
}
