import { put, list, get, del } from "@vercel/blob";

/**
 * Petit stockage de fichiers JSON (un fichier par élément).
 * - avec Vercel Blob (variable BLOB_READ_WRITE_TOKEN) : conservé durablement ;
 * - sans : en mémoire du serveur (démo locale seulement).
 */
const access = (process.env.BLOB_ACCESS === "public" ? "public" : "private") as "public" | "private";
export const persistent = !!process.env.BLOB_READ_WRITE_TOKEN;

const memory: Map<string, string> = ((globalThis as { __memoraStore?: Map<string, string> }).__memoraStore ??= new Map());

export async function listJson<T>(prefix: string): Promise<T[]> {
  if (!persistent) {
    return [...memory.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => JSON.parse(v) as T);
  }
  const { blobs } = await list({ prefix, limit: 1000 });
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        const r = await get(b.pathname, { access, useCache: false });
        if (!r) return null;
        return JSON.parse(await new Response(r.stream).text()) as T;
      } catch {
        return null;
      }
    }),
  );
  return items.filter((x): x is Awaited<T> => x !== null) as T[];
}

export async function putJson(path: string, value: unknown) {
  const text = JSON.stringify(value);
  if (!persistent) {
    memory.set(path, text);
    return;
  }
  await put(path, text, { access, contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
}

export async function delJson(path: string) {
  if (!persistent) {
    memory.delete(path);
    return;
  }
  await del(path);
}
