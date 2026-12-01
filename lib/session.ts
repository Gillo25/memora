import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, User } from "./users";
import { getAccount } from "./directory";

export const COOKIE_NAME = "memora_session";
const COOKIE = COOKIE_NAME;
/** Déconnexion automatique après 30 minutes sans activité (chaque page visitée relance le compteur, voir proxy.ts). */
export const MAX_AGE = 60 * 30;

function secret() {
  return process.env.SESSION_SECRET || "memora-dev-secret-change-me";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Le jeton contient le profil (sans mot de passe), signé : pas besoin de base de données à chaque requête. */
export function makeToken(user: User) {
  const { id, name, role, level, classId, classLabel, childId } = user;
  const p = { id, name, role, level, classId, classLabel, childId };
  const payload = Buffer.from(JSON.stringify({ u: id, p, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined): User | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    if (!data.p || data.p.id !== data.u) return null;
    return data.p as User;
  } catch {
    return null;
  }
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};

export async function setSession(user: User) {
  const jar = await cookies();
  jar.set(COOKIE, makeToken(user), COOKIE_OPTIONS);
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const fromToken = readToken(jar.get(COOKIE)?.value);
  if (!fromToken) return null;
  // Compte désactivé ou supprimé par l'administration : plus d'accès. Sinon, profil à jour.
  const acc = await getAccount(fromToken.id).catch(() => null);
  if (!acc) return fromToken;
  if (!acc.active) return null;
  const { passwordHash: _h, active: _a, createdAt: _c, updatedAt: _u, passwordChangedAt: _p, ...profile } = acc;
  return profile;
}

/** Pour les pages : redirige vers la connexion si le rôle ne correspond pas. */
export async function requireUser(roles?: Role[]): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  if (roles && !roles.includes(user.role)) redirect("/connexion");
  return user;
}
