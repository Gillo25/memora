export type Role = "eleve" | "enseignant" | "parent" | "admin";
export type Level = "primaire" | "co";

export type User = {
  id: string;
  name: string;
  role: Role;
  level?: Level; // élèves uniquement
  classLabel?: string;
  childId?: string; // parents uniquement
};

// Comptes de démonstration du prototype.
// Le mot de passe commun est défini par DEMO_PASSWORD (par défaut "memora2026").
export const USERS: Record<string, User> = {
  lea: { id: "lea", name: "Léa Dubois", role: "eleve", level: "primaire", classLabel: "6P · Mme Rochat" },
  noah: { id: "noah", name: "Noah Martin", role: "eleve", level: "co", classLabel: "10e · M. Favre" },
  rochat: { id: "rochat", name: "Claire Rochat", role: "enseignant", classLabel: "6P" },
  favre: { id: "favre", name: "Marc Favre", role: "enseignant", classLabel: "10e histoire" },
  dubois: { id: "dubois", name: "Sophie Dubois", role: "parent", childId: "lea" },
  admin: { id: "admin", name: "Administrateur Memora", role: "admin" },
};

export function demoPassword() {
  return process.env.DEMO_PASSWORD || "memora2026";
}

export function homeFor(user: User) {
  switch (user.role) {
    case "eleve":
      return "/eleve";
    case "enseignant":
      return "/enseignant";
    case "parent":
      return "/parent";
    case "admin":
      return "/admin";
  }
}
