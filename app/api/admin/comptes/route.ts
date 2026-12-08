import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { allAccounts, allClasses, freeId, getAccount, getClass, publicUser, saveAccount, saveClass, type Account } from "@/lib/directory";
import { checkPassword, generatePassword, hashPassword, PASSWORD_RULES } from "@/lib/passwords";
import type { Role } from "@/lib/users";
import { findBadWord } from "@/lib/moderation";

const ROLES: Role[] = ["eleve", "enseignant", "parent", "admin"];

async function admin() {
  const u = readToken((await cookies()).get("memora_session")?.value);
  if (!u || u.role !== "admin") return null;
  const acc = await getAccount(u.id);
  return acc && acc.active ? acc : null;
}

const bad = (msg: string, status = 400) => new Response(msg, { status });

/** Vérifie et applique le rattachement (classe pour élève/enseignant, enfant pour parent). */
async function attach(a: Account, body: Record<string, unknown>) {
  if (a.role === "eleve" || a.role === "enseignant") {
    const classId = typeof body.classId === "string" ? body.classId : a.classId;
    if (a.role === "eleve" && !classId) return "Choisis la classe de l'élève.";
    if (classId) {
      const c = await getClass(classId);
      if (!c) return "Classe inconnue.";
      a.classId = c.id;
      if (a.role === "eleve") a.level = c.level;
    } else a.classId = undefined;
    a.childId = undefined;
  } else if (a.role === "parent") {
    const childId = typeof body.childId === "string" ? body.childId : a.childId;
    const child = childId ? await getAccount(childId) : null;
    if (!child || child.role !== "eleve") return "Choisis l'enfant (un compte élève).";
    a.childId = child.id;
    a.classId = undefined;
    a.level = undefined;
    a.classLabel = undefined;
  } else {
    a.classId = a.childId = a.level = a.classLabel = undefined;
  }
  return null;
}

/** Mot de passe : choisi par l'admin (vérifié) ou généré. Renvoie le mot de passe en clair une seule fois. */
async function setPassword(a: Account, body: Record<string, unknown>) {
  let pwd = typeof body.password === "string" ? body.password : "";
  if (body.generatePassword) pwd = generatePassword();
  if (!pwd) return { error: null, shown: null };
  const missing = checkPassword(pwd, a.id);
  if (missing.length) return { error: `Mot de passe refusé. Il manque : ${missing.join(", ")}.`, shown: null };
  a.passwordHash = await hashPassword(pwd);
  a.passwordChangedAt = new Date().toISOString();
  return { error: null, shown: pwd };
}

export async function GET() {
  if (!(await admin())) return bad("Réservé à l'administration.", 403);
  const [accounts, classes] = await Promise.all([allAccounts(), allClasses()]);
  return Response.json({ accounts: accounts.map(publicUser), classes, rules: PASSWORD_RULES });
}

/** Créer un compte : élève, enseignant, parent ou administrateur. */
export async function POST(req: Request) {
  const me = await admin();
  if (!me) return bad("Réservé à l'administration.", 403);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const role = body.role as Role;
  if (!ROLES.includes(role)) return bad("Rôle inconnu.");
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  if (name.length < 2) return bad("Indique le prénom et le nom.");
  if (findBadWord(name)) return bad("Ce nom contient un mot inapproprié.");
  let id = typeof body.id === "string" && body.id.trim() ? body.id.trim().toLowerCase() : await freeId(name);
  if (!/^[a-z0-9][a-z0-9._-]{1,39}$/.test(id)) return bad("Identifiant invalide (lettres minuscules, chiffres, point, tiret).");
  if (await getAccount(id)) return bad(`L'identifiant « ${id} » existe déjà.`);

  const a: Account = { id, name, role, active: true, createdAt: new Date().toISOString() };
  const err = await attach(a, body);
  if (err) return bad(err);
  const pw = await setPassword(a, { ...body, generatePassword: body.password ? false : true });
  if (pw.error) return bad(pw.error);

  if (role === "enseignant" && a.classId && body.titulaire) {
    const c = await getClass(a.classId);
    if (c) await saveClass({ ...c, teacherId: a.id });
  }
  await saveAccount(a);
  return Response.json({ account: publicUser(a), password: pw.shown });
}

/** Modifier un compte : nom, rattachement, rôle, accès (actif / désactivé), mot de passe. */
export async function PATCH(req: Request) {
  const me = await admin();
  if (!me) return bad("Réservé à l'administration.", 403);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const current = typeof body.id === "string" ? await getAccount(body.id) : null;
  if (!current) return bad("Compte introuvable.", 404);
  const a: Account = { ...current };

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    if (findBadWord(body.name)) return bad("Ce nom contient un mot inapproprié.");
    a.name = body.name.trim().slice(0, 80);
  }
  if (typeof body.role === "string") {
    if (!ROLES.includes(body.role as Role)) return bad("Rôle inconnu.");
    if (a.id === me.id && body.role !== "admin") return bad("Tu ne peux pas retirer ton propre accès administrateur.");
    a.role = body.role as Role;
  }
  if (typeof body.active === "boolean") {
    if (a.id === me.id && !body.active) return bad("Tu ne peux pas désactiver ton propre compte.");
    a.active = body.active;
  }
  if ("classId" in body || "childId" in body || "role" in body) {
    const err = await attach(a, body);
    if (err) return bad(err);
  }
  const pw = await setPassword(a, body);
  if (pw.error) return bad(pw.error);
  await saveAccount(a);
  return Response.json({ account: publicUser(a), password: pw.shown });
}
