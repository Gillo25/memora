"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="stack" style={{ gap: 16 }}>
      <div className="field">
        <label htmlFor="identifiant">Identifiant</label>
        <input id="identifiant" name="identifiant" type="text" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="motdepasse">Mot de passe</label>
        <input id="motdepasse" name="motdepasse" type="password" autoComplete="current-password" required />
      </div>
      {state.error && <div className="error" role="alert">{state.error}</div>}
      <button className="btn" type="submit" disabled={pending} style={{ marginTop: 6, width: "100%" }}>{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
