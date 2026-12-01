"use server";

import { redirect } from "next/navigation";
import { USERS, demoPassword, homeFor } from "@/lib/users";
import { setSession, clearSession } from "@/lib/session";
import { getAccount } from "@/lib/directory";
import { verifyPassword } from "@/lib/passwords";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const id = String(form.get("identifiant") ?? "").trim().toLowerCase();
  const pwd = String(form.get("motdepasse") ?? "");
  const acc = await getAccount(id);
  // Compte avec son propre mot de passe (défini par l'administration), sinon mot de passe de démonstration.
  const ok = acc ? (acc.passwordHash ? await verifyPassword(pwd, acc.passwordHash) : pwd === demoPassword()) : false;
  if (!acc || !ok) return { error: "Identifiant ou mot de passe incorrect." };
  if (!acc.active) return { error: "Ce compte est désactivé. Demande à l'administration de ton école." };
  await setSession(acc);
  redirect(homeFor(acc));
}

/** Connexion en un clic avec un compte de démonstration (prototype uniquement). */
export async function demoLogin(form: FormData) {
  const id = String(form.get("compte") ?? "");
  if (!USERS[id]) redirect("/connexion");
  const acc = await getAccount(id);
  if (!acc || !acc.active) redirect("/connexion?desactive=1");
  await setSession(acc);
  redirect(homeFor(acc));
}

export async function logout() {
  await clearSession();
  redirect("/connexion");
}
