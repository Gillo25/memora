import { randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pwd: string, salt: Buffer, len: number) => Promise<Buffer>;

/** Règles de sécurité des mots de passe (comptes créés par l'administration). */
export const PASSWORD_RULES = [
  "au moins 12 caractères",
  "une majuscule et une minuscule",
  "un chiffre",
  "un caractère spécial (! ? @ # $ % & * - _ + =)",
  "ne contient pas l'identifiant",
];

/** Renvoie la liste des règles non respectées (vide = mot de passe accepté). */
export function checkPassword(pwd: string, identifiant = ""): string[] {
  const missing: string[] = [];
  if (pwd.length < 12) missing.push("au moins 12 caractères");
  if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd)) missing.push("une majuscule et une minuscule");
  if (!/[0-9]/.test(pwd)) missing.push("un chiffre");
  if (!/[^A-Za-z0-9]/.test(pwd)) missing.push("un caractère spécial");
  if (identifiant && pwd.toLowerCase().includes(identifiant.toLowerCase())) missing.push("ne pas contenir l'identifiant");
  if (pwd.length > 128) missing.push("128 caractères maximum");
  return missing;
}

// Sans caractères faciles à confondre (0/O, 1/l/I) : plus simple à recopier pour un élève.
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGIT = "23456789";
const SPECIAL = "!?@#$%&*-_+=";

/** Génère un mot de passe aléatoire qui respecte toutes les règles. */
export function generatePassword(length = 14) {
  const all = UPPER + LOWER + DIGIT + SPECIAL;
  const pick = (set: string) => set[randomInt(set.length)];
  const chars = [pick(UPPER), pick(LOWER), pick(DIGIT), pick(SPECIAL)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export async function hashPassword(pwd: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(pwd, salt, 32);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(pwd: string, stored: string) {
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const got = await scrypt(pwd, Buffer.from(salt, "base64"), expected.length);
  return got.length === expected.length && timingSafeEqual(got, expected);
}
