import { listJson, putJson } from "./store";
import { CLASSES, USERS, type Level, type Role, type SchoolClass, type User } from "./users";

/**
 * Annuaire : comptes et classes.
 * Les comptes de démonstration (lib/users.ts) servent de base ; ce que l'administration
 * crée ou modifie est enregistré dans le stockage et passe devant.
 */
export type Account = User & {
  active: boolean;
  passwordHash?: string; // absent = mot de passe de démonstration
  passwordChangedAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

type StoredClass = SchoolClass & { createdAt?: string };

const ACC = "comptes/";
const CLS = "classes/";

let cache: { at: number; accounts: Map<string, Account>; classes: Map<string, StoredClass> } | null = null;

export function invalidateDirectory() {
  cache = null;
}

async function load() {
  if (cache && Date.now() - cache.at < 5000) return cache;
  const [storedAcc, storedCls] = await Promise.all([
    listJson<Account>(ACC).catch(() => []),
    listJson<StoredClass>(CLS).catch(() => []),
  ]);
  const classes = new Map<string, StoredClass>(Object.values(CLASSES).map((c) => [c.id, c]));
  for (const c of storedCls) classes.set(c.id, c);
  const accounts = new Map<string, Account>(Object.values(USERS).map((u) => [u.id, { ...u, active: true }]));
  for (const a of storedAcc) accounts.set(a.id, a);
  // Libellés de classe toujours à jour
  for (const a of accounts.values()) {
    const c = a.classId ? classes.get(a.classId) : undefined;
    if (c) {
      a.classLabel = a.role === "eleve" ? c.label : c.label.split(" · ")[0];
      if (a.role === "eleve") a.level = c.level;
    }
  }
  cache = { at: Date.now(), accounts, classes };
  return cache;
}

/** Profil public (sans mot de passe). */
export function publicUser(a: Account): User & { active: boolean; hasOwnPassword: boolean; passwordChangedAt?: string } {
  const { passwordHash, ...rest } = a;
  return { ...rest, hasOwnPassword: !!passwordHash };
}

export async function getAccount(id: string) {
  return (await load()).accounts.get(id) ?? null;
}

export async function allAccounts() {
  return [...(await load()).accounts.values()];
}

export async function allClasses() {
  return [...(await load()).classes.values()].sort((a, b) => a.label.localeCompare(b.label, "fr", { numeric: true }));
}

export async function getClass(id: string) {
  return (await load()).classes.get(id) ?? null;
}

export async function saveAccount(a: Account) {
  await putJson(`${ACC}${a.id}.json`, { ...a, updatedAt: new Date().toISOString() });
  invalidateDirectory();
}

export async function saveClass(c: StoredClass) {
  await putJson(`${CLS}${c.id}.json`, c);
  invalidateDirectory();
}

/** Classes vers lesquelles un utilisateur peut partager, avec leurs élèves actifs. */
export async function classesFor(user: User) {
  const { accounts, classes } = await load();
  const ids =
    user.role === "admin"
      ? [...classes.keys()]
      : user.role === "enseignant"
        ? [...classes.values()].filter((c) => c.teacherId === user.id || c.id === user.classId).map((c) => c.id)
        : [];
  return ids.map((id) => ({
    ...classes.get(id)!,
    students: [...accounts.values()]
      .filter((u) => u.role === "eleve" && u.classId === id && u.active)
      .map((u) => ({ id: u.id, name: u.name })),
  }));
}

/** Identifiant libre à partir du nom : « Léa Dubois » → « lea.dubois », « lea.dubois2 »… */
export async function freeId(name: string) {
  const base =
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")
      .slice(0, 30) || "compte";
  const { accounts } = await load();
  let id = base;
  for (let n = 2; accounts.has(id); n++) id = `${base}${n}`;
  return id;
}

export type { Role, Level };
