import { persistent, redis, redisMany } from "./store";
import { allAccounts, allClasses, getAccount, getClass } from "./directory";
import type { User } from "./users";

/**
 * Messagerie parents ↔ enseignants.
 * Une conversation relie un parent et l'enseignant·e de la classe de son enfant.
 * Les messages sont rangés dans une liste Redis (un message = une entrée, dans l'ordre).
 */
export type ChatMsg = {
  id: string;
  from: string;
  fromName: string;
  text: string;
  at: string;
  editedAt?: string; // modifié par son auteur
  deleted?: "auteur" | "admin"; // supprimé : le texte est effacé, une mention reste à sa place
};
export type Contact = { conv: string; otherId: string; otherName: string; childName: string; classLabel: string };

export const convId = (parentId: string, teacherId: string) => `${parentId}~${teacherId}`;
const listKey = (conv: string) => `memora:messages:${conv}`;
const seenKey = (userId: string) => `memora:messages-lus:${userId}`;
const revKey = (conv: string) => `memora:messages-rev:${conv}`; // augmente à chaque modification ou suppression
const ALL = "memora:conversations"; // toutes les conversations (pour l'administration)
export const convParts = (conv: string) => {
  const [parentId, teacherId] = conv.split("~");
  return { parentId, teacherId };
};

// Sans Redis (démo locale) : en mémoire
const mem = ((globalThis as { __memoraChat?: { lists: Map<string, string[]>; seen: Map<string, number>; rev: Map<string, number> } }).__memoraChat ??= {
  lists: new Map(),
  seen: new Map(),
  rev: new Map(),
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

/** Messages à partir du n-ième (pour ne récupérer que les nouveaux), et le numéro de version des modifications. */
export async function readMessages(conv: string, after = 0): Promise<{ messages: ChatMsg[]; total: number; rev: number }> {
  if (!persistent) {
    const all = mem.lists.get(conv) ?? [];
    return { messages: all.slice(after).map((m: string) => JSON.parse(m) as ChatMsg), total: all.length, rev: mem.rev.get(conv) ?? 0 };
  }
  const [items, total, rev] = (await redisMany([
    ["LRANGE", listKey(conv), after, -1],
    ["LLEN", listKey(conv)],
    ["GET", revKey(conv)],
  ])) as [string[], number, string | null];
  return { messages: items.map((m) => JSON.parse(m) as ChatMsg), total, rev: Number(rev ?? 0) };
}

export async function addMessage(conv: string, msg: ChatMsg) {
  const text = JSON.stringify(msg);
  if (!persistent) {
    const list = mem.lists.get(conv) ?? [];
    list.push(text);
    mem.lists.set(conv, list);
    return list.length;
  }
  const [n] = (await redisMany([
    ["RPUSH", listKey(conv), text],
    ["SADD", ALL, conv],
  ])) as [number, number];
  return n;
}

/** Modifie un message en place (le message garde sa position dans la conversation). */
export async function updateMessage(conv: string, id: string, change: (m: ChatMsg) => ChatMsg | null) {
  const all: string[] = persistent ? ((await redis<string[]>(["LRANGE", listKey(conv), 0, -1])) ?? []) : (mem.lists.get(conv) ?? []);
  const index = all.findIndex((t: string) => (JSON.parse(t) as ChatMsg).id === id);
  if (index < 0) return { error: "introuvable" as const };
  const next = change(JSON.parse(all[index]) as ChatMsg);
  if (!next) return { error: "refuse" as const };
  if (!persistent) {
    all[index] = JSON.stringify(next);
    mem.rev.set(conv, (mem.rev.get(conv) ?? 0) + 1);
  } else {
    await redisMany([
      ["LSET", listKey(conv), index, JSON.stringify(next)],
      ["INCR", revKey(conv)],
    ]);
  }
  return { message: next };
}

/** Supprime toute une conversation (administration). */
export async function deleteConversation(conv: string) {
  const { parentId, teacherId } = convParts(conv);
  if (!persistent) {
    mem.lists.delete(conv);
    mem.seen.delete(`${parentId}|${conv}`);
    mem.seen.delete(`${teacherId}|${conv}`);
    mem.rev.set(conv, (mem.rev.get(conv) ?? 0) + 1);
    return;
  }
  await redisMany([
    ["DEL", listKey(conv)],
    ["HDEL", seenKey(parentId), conv],
    ["HDEL", seenKey(teacherId), conv],
    ["SREM", ALL, conv],
    ["INCR", revKey(conv)],
  ]);
}

/** Toutes les conversations, avec leur nombre de messages et le dernier message (administration). */
export async function allConversations(): Promise<{ conv: string; total: number; last: ChatMsg | null }[]> {
  // Toutes les paires parent ↔ enseignant possibles, en plus de celles déjà enregistrées
  const accounts = await allAccounts();
  const classes = new Map((await allClasses()).map((c) => [c.id, c]));
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const pairs = accounts.flatMap((p) => {
    const cls = p.role === "parent" && p.childId ? classes.get(byId.get(p.childId)?.classId ?? "") : undefined;
    return cls ? [convId(p.id, cls.teacherId)] : [];
  });
  if (!persistent) {
    return [...mem.lists.entries()].map(([conv, l]) => ({ conv, total: l.length, last: l.length ? (JSON.parse(l[l.length - 1]) as ChatMsg) : null }));
  }
  const convs = [...new Set([...((await redis<string[]>(["SMEMBERS", ALL])) ?? []), ...pairs])];
  if (!convs.length) return [];
  const res = await redisMany(convs.flatMap((c) => [["LLEN", listKey(c)], ["LINDEX", listKey(c), -1]]));
  return convs
    .map((conv, i) => {
      const last = res[i * 2 + 1] as string | null;
      return { conv, total: res[i * 2] as number, last: last ? (JSON.parse(last) as ChatMsg) : null };
    })
    .filter((c) => c.total > 0);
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
