import Shell from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { logout } from "@/app/actions";
import { getAccount, getClass } from "@/lib/directory";

const ROLE: Record<string, string> = { eleve: "Élève", enseignant: "Enseignant·e", parent: "Parent", admin: "Administrateur" };

export default async function ProfilPage() {
  const user = await requireUser();
  const cls = user.classId ? await getClass(user.classId) : undefined;
  const child = user.childId ? await getAccount(user.childId) : undefined;
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const rows: [string, string][] = [
    ["Nom", user.name],
    ["Identifiant", user.id],
    ["Rôle", ROLE[user.role]],
    ...(cls ? [["Classe", cls.label] as [string, string]] : []),
    ...(user.role === "eleve" && user.level ? [["Niveau", user.level === "primaire" ? "Primaire (1P–8P)" : "Cycle d'orientation (9e–11e)"] as [string, string]] : []),
    ...(child ? [["Enfant suivi", `${child.name} · ${child.classLabel ?? ""}`] as [string, string]] : []),
  ];
  return (
    <Shell user={user} active="/profil">
      <h1>Mon profil</h1>
      <section className="card stack">
        <div className="row" style={{ gap: 16 }}>
          <span className="avatar big" aria-hidden="true">{initials}</span>
          <div>
            <h2 style={{ fontSize: 24 }}>{user.name}</h2>
            <p className="muted">{ROLE[user.role]}{user.classLabel ? ` · ${user.classLabel}` : ""}</p>
          </div>
        </div>
        <table className="data">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}><th style={{ width: 160 }}>{k}</th><td>{v}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 22 }}>Sécurité</h2>
        <p className="muted">
          Tu es déconnecté·e automatiquement après 30 minutes sans activité. Sur un ordinateur partagé, pense à te déconnecter à la fin.
          {user.role === "eleve" && " Ton mot de passe t'est donné par ton enseignant·e : ne le partage pas."}
        </p>
        <form action={logout}>
          <button className="btn" type="submit">Se déconnecter</button>
        </form>
      </section>
    </Shell>
  );
}
