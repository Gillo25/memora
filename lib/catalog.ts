import type { Source } from "./sources";
import type { Level } from "./users";

export type Book = {
  page: string; // titre de la page dans la source
  title: string; // titre affiché
  subject: Subject;
  source: Source;
  levels: Level[];
  coverFile?: string; // image de couverture choisie à la main (Wikimedia Commons) si l'article n'en a pas
};

export type Subject = "Français" | "Mathématiques" | "Sciences" | "Histoire" | "Géographie" | "Arts et musique";

export const SUBJECT_COLORS: Record<Subject, string> = {
  "Français": "#B45309",
  "Mathématiques": "#047857",
  "Sciences": "#0369A1",
  "Histoire": "#7C3AED",
  "Géographie": "#0E7490",
  "Arts et musique": "#BE123C",
};

// Bibliothèque de départ : articles d'encyclopédies libres, choisis par matière et par niveau.
// Les titres sont ceux des pages des sources ; si une page est renommée, Memora la retrouve par la recherche.
export const CATALOG: Book[] = [
  // Primaire (Vikidia, 8-13 ans)
  { page: "Volcan", title: "Les volcans", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Cycle de l'eau", title: "Le cycle de l'eau", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Système solaire", title: "Le système solaire", subject: "Sciences", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Dinosaure", title: "Les dinosaures", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Abeille", title: "Les abeilles", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Fraction", title: "Les fractions", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Triangle", title: "Le triangle", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Multiplication", title: "La multiplication", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Jean de La Fontaine", title: "Jean de La Fontaine", subject: "Français", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Conte", title: "Le conte", subject: "Français", source: "vikidia", levels: ["primaire"] },
  { page: "Genève", title: "Genève", subject: "Géographie", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Suisse", title: "La Suisse", subject: "Géographie", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Moyen Âge", title: "Le Moyen Âge", subject: "Histoire", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Préhistoire", title: "La Préhistoire", subject: "Histoire", source: "vikidia", levels: ["primaire"] },
  { page: "Wolfgang Amadeus Mozart", title: "Mozart", subject: "Arts et musique", source: "vikidia", levels: ["primaire", "co"] },

  { page: "Loup", title: "Le loup", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Lune", title: "La Lune", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Corps humain", title: "Le corps humain", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Arbre", title: "Les arbres", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Papillon", title: "Les papillons", subject: "Sciences", source: "vikidia", levels: ["primaire"] },
  { page: "Addition", title: "L'addition", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Division", title: "La division", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Cercle", title: "Le cercle", subject: "Mathématiques", source: "vikidia", levels: ["primaire"] },
  { page: "Fable", title: "La fable", subject: "Français", source: "vikidia", levels: ["primaire"] },
  { page: "Charles Perrault", title: "Charles Perrault", subject: "Français", source: "vikidia", levels: ["primaire"] },
  { page: "Égypte antique", title: "L'Égypte antique", subject: "Histoire", source: "vikidia", levels: ["primaire"] },
  { page: "Château fort", title: "Le château fort", subject: "Histoire", source: "vikidia", levels: ["primaire"] },
  { page: "Rome antique", title: "La Rome antique", subject: "Histoire", source: "vikidia", levels: ["primaire"] },
  { page: "Europe", title: "L'Europe", subject: "Géographie", source: "vikidia", levels: ["primaire"] },
  { page: "Montagne", title: "La montagne", subject: "Géographie", source: "vikidia", levels: ["primaire"] },
  { page: "Ludwig van Beethoven", title: "Beethoven", subject: "Arts et musique", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Claude Monet", title: "Claude Monet", subject: "Arts et musique", source: "vikidia", levels: ["primaire"] },

  // Cycle d'orientation (Vikidia et Wikipédia)
  { page: "Révolution industrielle", title: "La révolution industrielle", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Première Guerre mondiale", title: "La Première Guerre mondiale", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Réforme protestante", title: "La Réforme protestante", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Jean Calvin", title: "Jean Calvin", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Photosynthèse", title: "La photosynthèse", subject: "Sciences", source: "vikidia", levels: ["co"] },
  { page: "Cellule (biologie)", title: "La cellule", subject: "Sciences", source: "vikidia", levels: ["co"] },
  { page: "Réchauffement climatique", title: "Le réchauffement climatique", subject: "Sciences", source: "vikidia", levels: ["co"] },
  { page: "Théorème de Pythagore", title: "Le théorème de Pythagore", subject: "Mathématiques", source: "vikidia", levels: ["co"] },
  { page: "Équation", title: "Les équations", subject: "Mathématiques", source: "vikidia", levels: ["co"], coverFile: "Équation-paramétrée.svg" },
  { page: "Victor Hugo", title: "Victor Hugo", subject: "Français", source: "vikidia", levels: ["co"] },
  { page: "Molière", title: "Molière", subject: "Français", source: "vikidia", levels: ["co"] },
  { page: "Révolution française", title: "La Révolution française", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Renaissance", title: "La Renaissance", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Napoléon Ier", title: "Napoléon Ier", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Guerre froide", title: "La guerre froide", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Démocratie", title: "La démocratie", subject: "Histoire", source: "vikidia", levels: ["co"] },
  { page: "Atome", title: "L'atome", subject: "Sciences", source: "vikidia", levels: ["co"] },
  { page: "Acide désoxyribonucléique", title: "L'ADN", subject: "Sciences", source: "vikidia", levels: ["co"] },
  { page: "Volcanisme", title: "Le volcanisme", subject: "Sciences", source: "wikipedia", levels: ["co"] },
  { page: "Pourcentage", title: "Les pourcentages", subject: "Mathématiques", source: "vikidia", levels: ["co"] },
  { page: "Probabilité", title: "Les probabilités", subject: "Mathématiques", source: "vikidia", levels: ["co"] },
  { page: "Émile Zola", title: "Émile Zola", subject: "Français", source: "vikidia", levels: ["co"] },
  { page: "Jules Verne", title: "Jules Verne", subject: "Français", source: "vikidia", levels: ["primaire", "co"] },
  { page: "Union européenne", title: "L'Union européenne", subject: "Géographie", source: "vikidia", levels: ["co"] },
  { page: "Mondialisation", title: "La mondialisation", subject: "Géographie", source: "vikidia", levels: ["co"] },
  { page: "Pablo Picasso", title: "Pablo Picasso", subject: "Arts et musique", source: "vikidia", levels: ["co"] },
  { page: "Rhône", title: "Le Rhône", subject: "Géographie", source: "wikipedia", levels: ["co"] },

  // Cycle d'orientation : articles Wikipédia (plus complets)
  { page: "Léman", title: "Le Léman", subject: "Géographie", source: "wikipedia", levels: ["co"] },
  { page: "Alpes", title: "Les Alpes", subject: "Géographie", source: "wikipedia", levels: ["co"] },
  { page: "Histoire de la Suisse", title: "Histoire de la Suisse", subject: "Histoire", source: "wikipedia", levels: ["co"], coverFile: "Bundesbrief.jpg" },
  { page: "Seconde Guerre mondiale", title: "La Seconde Guerre mondiale", subject: "Histoire", source: "wikipedia", levels: ["co"] },
  { page: "Albert Einstein", title: "Albert Einstein", subject: "Sciences", source: "wikipedia", levels: ["co"] },
  { page: "Électricité", title: "L'électricité", subject: "Sciences", source: "wikipedia", levels: ["co"] },
  { page: "Nombre premier", title: "Les nombres premiers", subject: "Mathématiques", source: "wikipedia", levels: ["co"] },
  { page: "Jean-Jacques Rousseau", title: "Jean-Jacques Rousseau", subject: "Français", source: "wikipedia", levels: ["co"] },
  { page: "Vincent van Gogh", title: "Vincent van Gogh", subject: "Arts et musique", source: "wikipedia", levels: ["co"] },
];

export function booksFor(level: Level) {
  return CATALOG.filter((b) => b.levels.includes(level));
}

export function subjectOf(page: string): Subject | undefined {
  return CATALOG.find((b) => b.page === page)?.subject;
}

/** Image de couverture choisie à la main pour un article, s'il y en a une. */
export function coverFileFor(page: string) {
  return CATALOG.find((b) => b.page === page)?.coverFile;
}
