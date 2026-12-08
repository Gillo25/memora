import { booksFor, CATALOG, type Book } from "./catalog";
import type { Level } from "./users";

/** Adresse d'un livre dans Memora. */
export const bookPath = (source: string, page: string) => `/lire/${source}/${encodeURIComponent(page)}`;

/** « Les volcans » → « les volcans » ; « Mozart » reste « Mozart ». */
export function inSentence(title: string) {
  return /^(Le|La|Les|L'|L’|Un|Une|Des)\b/.test(title) ? title.charAt(0).toLowerCase() + title.slice(1) : title;
}

/** Questions proposées quand l'élève lit un livre : elles parlent du sujet de la page. */
export function readingSuggestions(title: string, headings: string[]) {
  const t = inSentence(title);
  const part = headings.find((h) => h.length > 2 && h.length < 60 && !/^(notes|références|voir aussi|liens|bibliographie|sources)/i.test(h));
  return [
    `Qu'est-ce que je dois retenir sur ${t} ?`,
    part ? `Explique-moi la partie « ${part} »` : `Explique-moi un mot difficile du texte`,
    `Pose-moi 3 questions sur ${t} pour voir si j'ai compris`,
    `Trouve-moi un autre livre en lien avec ${t}`,
  ];
}

/** Questions proposées sur l'accueil de la bibliothèque : générales. */
export function homeSuggestions(level: Level, example?: Book) {
  const book = example ?? booksFor(level)[0];
  return [
    level === "primaire" ? "Cherche-moi un livre sur les animaux" : "Cherche-moi un livre sur l'histoire de Genève",
    "Donne-moi 3 sujets à réviser",
    `Résume-moi la page « ${book.title} »`,
    level === "primaire" ? "Aide-moi à préparer un petit exposé" : "Aide-moi à préparer un exposé",
  ];
}

/** Liste des livres de la bibliothèque, donnée à l'IA pour qu'elle puisse les conseiller. */
export function catalogForAi(level: Level) {
  return booksFor(level)
    .map((b) => `- ${b.title} (${b.subject}) → ${bookPath(b.source, b.page)}`)
    .join("\n");
}

/** Retrouve un livre de la bibliothèque à partir de son titre (« les volcans », « Volcan »…). */
export function findBook(query: string, level: Level) {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^(le|la|les|l'|l’)\s*/, "").trim();
  const q = norm(query);
  const pool = [...booksFor(level), ...CATALOG];
  return (
    pool.find((b) => norm(b.title) === q || norm(b.page) === q) ??
    pool.find((b) => norm(b.title).includes(q) || q.includes(norm(b.title)) || norm(b.page).includes(q))
  );
}
