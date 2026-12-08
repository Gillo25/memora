import { persistent, redis, redisMany } from "./store";
import { allAccounts, allClasses, getAccount, getClass } from "./directory";
import type { User } from "./users";

/**
 * Messagerie parents ↔ enseignants.
 * Une conversation relie un parent et l'enseignant·e de la classe de son enfant.
 * Les messages sont rangés dans une liste Redis (un message = une entrée, dans l'ordre).
 */
export type ChatMsg = { id: string; from: string; fromName: string; text: string; at: string };
export type Contact = { conv: string; otherId: string; otherName: string; childName: string; classLabel: string };

export const convId = (parentId: string, teacherId: string) => `${parentId}~${teacherId}`;
const listKey = (conv: string) => `memora:messages:${conv}`;
const seenKey = (userId: string) => `memora:messages-lus:${userId}`;

// Sans Redis (démo locale) : en mémoire
const mem = ((globalThis as { __memoraChat?: { lists: Map<string, string[]>; seen: Map<string, number> } }).__memoraChat ??= {
  lists: new Map(),
  seen: new Map(),
});

/** Personnes avec qui l'utilisateur peut discuter. */
export async function contactsFor(user: User): Promise<Contact[]> {
  if (user.role === "parent") {
    const child = user.childId ? await getAccount(user.childId) : null;
    const cls = child?.classId ? await getClass(child.classId) : null;
    if (!child || !cls) return [];
    const teacher = await getAccount(cls.teacherId);
    if (!teacher || !teacher.active) return [];
    return [{ conv: convId(user.id, teacher.id), otherId: teacher.id, otherName: teacher.name, childName: child.name, classLabel: cls.label }];
  }
  if (user.role === "enseignant") {
    const classes = (await allClasses()).filter((c) => c.teacherId === user.id || c.id === user.classId);
    const ids = new Set(classes.map((c) => c.id));
    const accounts = await allAccounts();
    const byId = new Map(accounts.map((a) => [a.id, a]));
    return accounts
      .filter((a) => a.role === "parent" && a.active && a.childId)
      .flatMap((p) => {
        const child = byId.get(p.childId!);
        if (!child?.classId || !ids.has(child.classId)) return [];
        return [{ conv: convId(p.id, user.id), otherId: p.id, otherName: p.name, childName: child.name, classLabel: classes.find((c) => c.id === child.classId)!.label }];
      })
      .sort((a, b) => a.childName.localeCompare(b.childName, "fr"));
  }
  return [];
}

export async function contactFor(user: User, conv: string) {
  return (await contactsFor(user)).find((c) => c.conv === conv) ?? null;
}

/** Messages à partir du n-ième (pour ne récupérer que les nouveaux). */
export async function readMessages(conv: string, after = 0): Promise<{ messages: ChatMsg[]; total: number }> {
  if (!persistent) {
    const all = mem.lists.get(conv) ?? [];
    return { messages: all.slice(after).map((m: string) => JSON.parse(m) as ChatMsg), total: all.length };
  }
  const [items, total] = (await redisMany([
    ["LRANGE", listKey(conv), after, -1],
    ["LLEN", listKey(conv)],
  ])) as [string[], number];
  return { messages: items.map((m) => JSON.parse(m) as ChatMsg), total };
}

export async function addMessage(conv: string, msg: ChatMsg) {
  const text = JSON.stringify(msg);
  if (!persistent) {
    const list = mem.lists.get(conv) ?? [];
    list.push(text);
    mem.lists.set(conv, list);
    return list.length;
  }
  return redis<number>(["RPUSH", listKey(conv), text]);
}

/** Retient jusqu'où l'utilisateur a lu la conversation. */
export async function markSeen(userId: string, conv: string, count: number) {
  if (!persistent) return void mem.seen.set(`${userId}|${conv}`, count);
  await redis(["HSET", seenKey(userId), conv, count]);
}

export async function seenBy(userId: string, conv: string) {
  if (!persistent) return mem.seen.get(`${userId}|${conv}`) ?? 0;
  return Number((await redis<string | null>(["HGET", seenKey(userId), conv])) ?? 0);
}

/** Nombre de messages non lus, par conversation. */
export async function unreadFor(user: User, contacts?: Contact[]) {
  const list = contacts ?? (await contactsFor(user));
  const out = new Map<string, number>();
  if (!list.length) return out;
  if (!persistent) {
    for (const c of list) out.set(c.conv, Math.max(0, (mem.lists.get(c.conv)?.length ?? 0) - (mem.seen.get(`${user.id}|${c.conv}`) ?? 0)));
    return out;
  }
  const res = await redisMany([["HGETALL", seenKey(user.id)], ...list.map((c) => ["LLEN", listKey(c.conv)])]);
  const flat = (res[0] as string[] | null) ?? [];
  const seen = new Map<string, number>();
  for (let i = 0; i < flat.length; i += 2) seen.set(flat[i], Number(flat[i + 1]));
  list.forEach((c, i) => out.set(c.conv, Math.max(0, (res[i + 1] as number) - (seen.get(c.conv) ?? 0))));
  return out;
}

export async function unreadTotal(user: User) {
  if (user.role !== "parent" && user.role !== "enseignant") return 0;
  const map = await unreadFor(user).catch(() => new Map<string, number>());
  return [...map.values()].reduce((a, b) => a + b, 0);
}

/** Refuse les numéros de téléphone et les adresses e-mail : tout passe par la messagerie. */
export function personalInfoError(text: string) {
  // Une suite d'au moins 9 chiffres (espaces, points ou tirets permis) : 079 123 45 67, +41 79 123 45 67…
  const phone = (text.match(/\+?\d[\d\s.\-/]{7,}\d/g) ?? []).some((m) => m.replace(/\D/g, "").length >= 9);
  if (phone) {
    return "Pour rester dans un cadre professionnel, n'échangez pas de numéro de téléphone : continuez la discussion ici.";
  }
  if (/[\w.+-]+@[\w-]+\.[\w.]{2,}/.test(text)) {
    return "Pour rester dans un cadre professionnel, n'échangez pas d'adresse e-mail personnelle : continuez la discussion ici.";
  }
  return null;
}
