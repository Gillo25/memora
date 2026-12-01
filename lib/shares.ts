import { put, list, get, del } from "@vercel/blob";
import type { Source } from "./sources";
import type { User } from "./users";

/** Ce qu'un enseignant partage : une activité créée (avec ou sans l'IA) ou un livre de la bibliothèque. */
export type Share = {
  id: string;
  kind: "activite" | "livre";
  title: string;
  content?: string; // activité (Markdown)
  book?: { source: Source; page: string; title: string; subject: string };
  target: { type: "classe"; classId: string } | { type: "eleve"; userId: string };
  targetLabel: string;
  note?: string;
  teacherId: string;
  teacherName: string;
  publishAt: string; // ISO : date à partir de laquelle les élèves le voient
  createdAt: string;
};

/**
 * Stockage :
 * - avec Vercel Blob (variable BLOB_READ_WRITE_TOKEN) : un fichier JSON par partage, conservé ;
 * - sans : en mémoire du serveur (démo seulement, peut disparaître).
 */
const PREFIX = "partages/";
const access = (process.env.BLOB_ACCESS === "public" ? "public" : "private") as "public" | "private";
export const persistent = !!process.env.BLOB_READ_WRITE_TOKEN;

const memory: Map<string, Share> = ((globalThis as { __memoraShares?: Map<string, Share> }).__memoraShares ??= new Map());

async function readAll(): Promise<Share[]> {
  if (!persistent) return [...memory.values()];
  const { blobs } = await list({ prefix: PREFIX, limit: 500 });
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        const r = await get(b.pathname, { access, useCache: false });
        if (!r) return null;
        return JSON.parse(await new Response(r.stream).text()) as Share;
      } catch {
        return null;
      }
    }),
  );
  return items.filter((x): x is Share => !!x);
}

export async function saveShare(share: Share) {
  if (!persistent) {
    memory.set(share.id, share);
    return;
  }
  await put(`${PREFIX}${share.id}.json`, JSON.stringify(share), {
    access,
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function deleteShare(id: string) {
  if (!persistent) {
    memory.delete(id);
    return;
  }
  await del(`${PREFIX}${id}.json`);
}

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
