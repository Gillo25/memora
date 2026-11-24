"use server";

import { redirect } from "next/navigation";
import { USERS, demoPassword, homeFor } from "@/lib/users";
import { setSession, clearSession } from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const id = String(form.get("identifiant") ?? "").trim().toLowerCase();
  const pwd = String(form.get("motdepasse") ?? "");
  const user = USERS[id];
  if (!user || pwd !== demoPassword()) {
    return { error: "Identifiant ou mot de passe incorrect." };
  }
  await setSession(user.id);
  redirect(homeFor(user));
}

/** Connexion en un clic avec un compte de démonstration (prototype uniquement). */
export async function demoLogin(form: FormData) {
  const id = String(form.get("compte") ?? "");
  const user = USERS[id];
  if (!user) redirect("/connexion");
  await setSession(user.id);
  redirect(homeFor(user));
}

export async function logout() {
  await clearSession();
  redirect("/connexion");
}
