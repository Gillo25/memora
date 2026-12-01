import SideNav from "./SideNav";
import type { User } from "@/lib/users";

const NAV: Record<User["role"], { href: string; label: string }[]> = {
  eleve: [
    { href: "/eleve", label: "Ma bibliothèque" },
    { href: "/eleve/aide", label: "Comprendre mes erreurs" },
    { href: "/eleve/devoirs", label: "Mes devoirs" },
  ],
  enseignant: [
    { href: "/enseignant", label: "Ma classe" },
    { href: "/enseignant/creer", label: "Créer avec l'IA" },
    { href: "/enseignant/bibliotheque", label: "Bibliothèque" },
    { href: "/enseignant/partages", label: "Mes partages" },
  ],
  parent: [{ href: "/parent", label: "Suivi de mon enfant" }],
  admin: [
    { href: "/admin", label: "Administration" },
    { href: "/enseignant/creer", label: "Tester la création IA" },
    { href: "/enseignant/partages", label: "Tous les partages" },
  ],
};

const ROLE_LABEL: Record<User["role"], string> = {
  eleve: "Élève",
  enseignant: "Enseignant·e",
  parent: "Parent",
  admin: "Administrateur",
};

/** compact : le menu latéral devient un bouton « Menu » en haut, pour laisser toute la place à la lecture. */
export default function Shell({ user, active, children, compact }: { user: User; active: string; children: React.ReactNode; compact?: boolean }) {
  const role = `${ROLE_LABEL[user.role]}${user.classLabel ? ` · ${user.classLabel}` : ""}`;
  return (
    <div className={compact ? "shell compact" : "shell"}>
      <SideNav items={NAV[user.role]} active={active} name={user.name} role={role} />
      <main className="main">{children}</main>
    </div>
  );
}
