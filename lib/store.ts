/**
 * Petit stockage de fichiers JSON (un élément = une entrée).
 * - avec Upstash Redis (variables KV_REST_API_URL / KV_REST_API_TOKEN) : conservé durablement ;
 * - sans : en mémoire du serveur (démo locale seulement).
 *
 * Un chemin "dossier/sous-dossier/nom.json" est rangé dans un « hash » Redis par dossier :
 * lire tout un dossier = 1 seule commande (HGETALL), au lieu d'un appel par fichier.
 */
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
export const persistent = !!(URL_ && TOKEN);

const memory: Map<string, string> = ((globalThis as { __memoraStore?: Map<string, string> }).__memoraStore ??= new Map());

type Cmd = (string | number)[];

/** Envoie une commande Redis à Upstash (API REST). */
export async function redis<T = unknown>(cmd: Cmd): Promise<T> {
  const res = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
  if (!res.ok || data.error) throw new Error(`Stockage : ${data.error ?? res.status}`);
  return data.result as T;
}

/** Plusieurs commandes en un seul aller-retour. */
export async function redisMany(cmds: Cmd[]): Promise<unknown[]> {
  if (!cmds.length) return [];
  const res = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => [])) as { result?: unknown; error?: string }[];
  if (!res.ok || !Array.isArray(data)) throw new Error(`Stockage : ${res.status}`);
  const err = data.find((d) => d.error);
  if (err) throw new Error(`Stockage : ${err.error}`);
  return data.map((d) => d.result);
}

function split(path: string) {
  const i = path.lastIndexOf("/");
  return { dir: `memora:${path.slice(0, i + 1)}`, name: path.slice(i + 1) };
}

/** Lit tous les éléments d'un dossier (le préfixe doit finir par "/"). */
export async function listJson<T>(prefix: string): Promise<T[]> {
  if (!persistent) {
    return [...memory.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => JSON.parse(v) as T);
  }
  const flat = (await redis<string[] | null>(["HGETALL", `memora:${prefix}`])) ?? [];
  const out: T[] = [];
  for (let i = 1; i < flat.length; i += 2) {
    try {
      out.push(JSON.parse(flat[i]) as T);
    } catch {
      /* entrée abîmée : ignorée */
    }
  }
  return out;
}

export async function putJson(path: string, value: unknown) {
  const text = JSON.stringify(value);
  if (!persistent) {
    memory.set(path, text);
    return;
  }
  const { dir, name } = split(path);
  await redis(["HSET", dir, name, text]);
}

export async function delJson(path: string) {
  if (!persistent) {
    memory.delete(path);
    return;
  }
  const { dir, name } = split(path);
  await redis(["HDEL", dir, name]);
}
