export type Role = "eleve" | "enseignant" | "parent" | "admin";
export type Level = "primaire" | "co";

export type User = {
  id: string;
  name: string;
  role: Role;
  level?: Level; // élèves uniquement
  classLabel?: string;
  classId?: string; // classe de l'élève, ou classe dont l'enseignant est titulaire
  childId?: string; // parents uniquement
  demo?: false; // false = élève fictif de la classe, sans bouton de connexion
};

export type SchoolClass = { id: string; label: string; level: Level; teacherId: string };

// Classes du prototype
export const CLASSES: Record<string, SchoolClass> = {
  "6P-rochat": { id: "6P-rochat", label: "6P · Mme Rochat", level: "primaire", teacherId: "rochat" },
  "10e-favre": { id: "10e-favre", label: "10e · M. Favre", level: "co", teacherId: "favre" },
};

// Comptes de démonstration du prototype.
// Le mot de passe commun est défini par DEMO_PASSWORD (par défaut "memora2026").
export const USERS: Record<string, User> = {
  lea: { id: "lea", name: "Léa Dubois", role: "eleve", level: "primaire", classLabel: "6P · Mme Rochat", classId: "6P-rochat" },
  noah: { id: "noah", name: "Noah Martin", role: "eleve", level: "co", classLabel: "10e · M. Favre", classId: "10e-favre" },
  rochat: { id: "rochat", name: "Claire Rochat", role: "enseignant", classLabel: "6P", classId: "6P-rochat" },
  favre: { id: "favre", name: "Marc Favre", role: "enseignant", classLabel: "10e histoire", classId: "10e-favre" },
  // Autres élèves des classes (fictifs, pour les partages)
  sami: { id: "sami", name: "Sami Benali", role: "eleve", level: "primaire", classLabel: "6P · Mme Rochat", classId: "6P-rochat", demo: false },
  ines: { id: "ines", name: "Inès Costa", role: "eleve", level: "primaire", classLabel: "6P · Mme Rochat", classId: "6P-rochat", demo: false },
  tim: { id: "tim", name: "Tim Keller", role: "eleve", level: "primaire", classLabel: "6P · Mme Rochat", classId: "6P-rochat", demo: false },
  emma: { id: "emma", name: "Emma Rossi", role: "eleve", level: "co", classLabel: "10e · M. Favre", classId: "10e-favre", demo: false },
  lucas: { id: "lucas", name: "Lucas Meyer", role: "eleve", level: "co", classLabel: "10e · M. Favre", classId: "10e-favre", demo: false },
  yara: { id: "yara", name: "Yara Haddad", role: "eleve", level: "co", classLabel: "10e · M. Favre", classId: "10e-favre", demo: false },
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

/** Classes vers lesquelles un utilisateur peut partager, avec leurs élèves. */
export function classesFor(user: User) {
  const ids = user.role === "admin" ? Object.keys(CLASSES) : user.role === "enseignant" && user.classId ? [user.classId] : [];
  return ids.map((id) => ({
    ...CLASSES[id],
    students: Object.values(USERS)
      .filter((u) => u.role === "eleve" && u.classId === id)
      .map((u) => ({ id: u.id, name: u.name })),
  }));
}
