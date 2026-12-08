import { cookies } from "next/headers";
import SideNav from "./SideNav";
import LiveRefresh from "./LiveRefresh";
import { sharesForStudent } from "@/lib/shares";
import { unreadTotal } from "@/lib/messages";
import type { User } from "@/lib/users";

const NAV: Record<User["role"], { href: string; label: string }[]> = {
  eleve: [
    { href: "/eleve", label: "Ma bibliothèque" },
    { href: "/eleve/aide", label: "Comprendre mes erreurs" },
    { href: "/eleve/devoirs", label: "Mes devoirs" },
    { href: "/calendrier", label: "Calendrier" },
  ],
  enseignant: [
    { href: "/enseignant", label: "Ma classe" },
    { href: "/enseignant/creer", label: "Créer avec l'IA" },
    { href: "/enseignant/bibliotheque", label: "Bibliothèque" },
    { href: "/enseignant/livres-pdf", label: "Mes livres PDF" },
    { href: "/enseignant/partages", label: "Mes partages" },
    { href: "/messages", label: "Messages des parents" },
    { href: "/calendrier", label: "Calendrier" },
  ],
  parent: [
    { href: "/parent", label: "Suivi de mon enfant" },
    { href: "/messages", label: "Contacter l'enseignant·e" },
    { href: "/calendrier", label: "Calendrier" },
  ],
  admin: [
    { href: "/admin", label: "Administration" },
    { href: "/enseignant/creer", label: "Tester la création IA" },
    { href: "/enseignant/partages", label: "Tous les partages" },
    { href: "/enseignant/livres-pdf", label: "Tous les livres PDF" },
    { href: "/admin/messages", label: "Messages parents-profs" },
    { href: "/calendrier", label: "Calendrier" },
  ],
};

const ROLE_LABEL: Record<User["role"], string> = {
  eleve: "Élève",
  enseignant: "Enseignant·e",
  parent: "Parent",
  admin: "Administrateur",
};

/** compact : le menu latéral devient un bouton « Menu » en haut, pour laisser toute la place à la lecture. */
export default async function Shell({ user, active, children, compact }: { user: User; active: string; children: React.ReactNode; compact?: boolean }) {
  const role = `${ROLE_LABEL[user.role]}${user.classLabel ? ` · ${user.classLabel}` : ""}`;
  // Élève : nombre de nouveautés (partages de l'enseignant pas encore vus) affiché sur « Mes devoirs »
  let items: { href: string; label: string; badge?: number }[] = NAV[user.role];
  if (user.role === "eleve") {
    const unseen = await unseenCount(user);
    if (unseen && active !== "/eleve/devoirs") items = items.map((i) => (i.href === "/eleve/devoirs" ? { ...i, badge: unseen } : i));
  }
  // Parent et enseignant : messages non lus sur « Messages »
  const chat = user.role === "parent" || user.role === "enseignant";
  if (chat && active !== "/messages") {
    const n = await unreadTotal(user);
    if (n) items = items.map((i) => (i.href === "/messages" ? { ...i, badge: n } : i));
  }
  return (
    <div className={compact ? "shell compact" : "shell"}>
      <SideNav items={items} active={active} name={user.name} role={role} />
      <main className="main">{children}</main>
      {user.role === "eleve" && <LiveRefresh url="/api/eleve/nouveautes" />}
      {chat && active !== "/messages" && <LiveRefresh url="/api/messages/nonlus" every={15_000} />}
    </div>
  );
}

export const seenCookie = (userId: string) => `memora_vu_${userId}`;

/** Partages publiés depuis la dernière visite de « Mes devoirs ». */
export async function unseenCount(user: User) {
  const lastSeen = decodeURIComponent((await cookies()).get(seenCookie(user.id))?.value ?? "");
  const shares = await sharesForStudent(user).catch(() => []);
  return shares.filter((s) => s.publishAt > lastSeen).length;
}
