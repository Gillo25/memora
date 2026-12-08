/**
 * Filtre de langage : bloque les insultes et grossièretés dans ce que les enseignants
 * envoient aux élèves (messages, activités, quiz, livres PDF) et dans les noms de comptes.
 * Fonctionne mot par mot, sans accents, et reconnaît les écritures déguisées
 * (lettres doublées, chiffres à la place des lettres : « c0nnnard »).
 */

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "€": "e" };

// Mots interdits (forme simplifiée : minuscules, sans accents)
const WORDS = [
  // français
  "con", "conne", "connard", "connards", "connasse", "connasses", "couillon", "couillons",
  "salaud", "salauds", "salop", "salope", "salopes", "salopard", "pute", "putes", "putain", "pétasse",
  "merde", "merdes", "merdeux", "merdique", "chier", "chiant", "chiante", "emmerde", "emmerder", "emmerdeur",
  "encule", "enculee", "encules", "enculer", "enculé", "niquer", "nique", "niquez", "ntm", "nik", "fdp", "tg", "pd", "pede",
  "batard", "batards", "batarde", "bouffon", "bouffonne", "abruti", "abrutie", "abrutis", "debile", "debiles",
  "cretin", "cretine", "cretins", "imbecile", "imbeciles", "idiot", "idiote", "idiots", "gogol", "mongol",
  "bite", "bites", "couille", "couilles", "foutre", "branleur", "branleuse", "bordel", "trouduc", "grognasse",
  "pouffiasse", "tapette", "tafiole", "negro", "bougnoule", "youpin",
  // anglais
  "fuck", "fucking", "fucker", "fucked", "shit", "bitch", "bitches", "asshole", "bastard", "dick", "cunt", "whore", "slut", "retard",
].map(simplify);

// Expressions de plusieurs mots
const PHRASES = ["ta gueule", "ferme ta gueule", "ta mere", "nique ta", "va te faire", "fils de pute", "gros porc", "sale chien", "va crever", "creve"].map(simplify);

function simplify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$€]/g, (c) => LEET[c] ?? c);
}

/** Mots du texte, simplifiés, avec les lettres répétées réduites (« connnnard » → « conard » et « connard »). */
function words(text: string) {
  return simplify(text)
    .split(/[^a-z]+/)
    .filter(Boolean);
}

const SET = new Set(WORDS);
const squash = (w: string) => w.replace(/(.)\1{2,}/g, "$1$1"); // 3 lettres identiques ou plus → 2
const squashAll = (w: string) => w.replace(/(.)\1+/g, "$1"); // toutes les lettres doublées → 1
const SET_SINGLE = new Set(WORDS.map(squashAll));

/** Renvoie le premier mot inapproprié trouvé, ou null si le texte est correct. */
export function findBadWord(text: string | undefined | null): string | null {
  if (!text) return null;
  for (const w of words(text)) {
    if (SET.has(w) || SET.has(squash(w))) return w;
    // « coooonnnaaard » : on compare aussi sans aucune lettre doublée (seulement pour les mots assez longs, pour éviter les faux positifs)
    if (w.length >= 5 && SET_SINGLE.has(squashAll(w))) return w;
  }
  // Lettres cachées par des symboles (un symbole = une lettre) : « s*lopard », « m#rde » ; ou séparées : « c.o.n.n.a.r.d »
  const MASK = /[*#_.\-+]/;
  for (const t of simplify(text).split(/[\s,;:!?'"()«»]+/)) {
    if (!MASK.test(t) || (t.match(/[a-z]/g) ?? []).length < 2) continue;
    const stripped = t.replace(/[^a-z]/g, "");
    if (SET.has(stripped) || (stripped.length >= 5 && SET_SINGLE.has(squashAll(stripped)))) return t;
    const core = t.replace(/^[^a-z]+|[^a-z]+$/g, ""); // ignore la ponctuation au début et à la fin
    if (!MASK.test(core)) continue;
    const re = new RegExp(`^${core.replace(/[^a-z*#_.\-+]/g, "").replace(/[*#_.\-+]/g, "[a-z]")}$`);
    const hit = WORDS.find((w) => w.length >= 4 && re.test(w));
    if (hit) return t;
  }
  const flat = ` ${words(text).join(" ")} `;
  for (const p of PHRASES) if (flat.includes(` ${p} `) || flat.includes(` ${p}`)) return p;
  return null;
}

export const isClean = (...texts: (string | undefined | null)[]) => texts.every((t) => !findBadWord(t));

/** Pour l'affichage : un message enregistré avant le filtre et inapproprié n'est plus montré. */
export const safeText = (text: string | undefined) => (text && !findBadWord(text) ? text : undefined);

/** Message d'erreur qui indique le mot trouvé, pour que l'enseignant·e puisse corriger. */
export function moderationError(...texts: (string | undefined | null)[]) {
  for (const t of texts) {
    const w = findBadWord(t);
    if (w) return `Le texte contient un mot inapproprié pour des élèves (« ${w} »). Merci de le reformuler avant de l'envoyer.`;
  }
  return null;
}
