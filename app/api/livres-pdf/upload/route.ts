import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { PDF_MAX_BYTES, PDF_PART_BYTES, savePart } from "@/lib/pdfbooks";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Reçoit un morceau (3 Mo max) d'un PDF envoyé par un enseignant.
 * Le fichier est rattaché à l'enseignant : personne d'autre ne peut le valider.
 */
export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return new Response("Réservé aux enseignants.", { status: 403 });
  const q = new URL(req.url).searchParams;
  const file = q.get("file") ?? "";
  const part = Number(q.get("part"));
  if (!UUID.test(file) || !Number.isInteger(part) || part < 0 || part >= Math.ceil(PDF_MAX_BYTES / PDF_PART_BYTES)) {
    return new Response("Envoi invalide.", { status: 400 });
  }
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > PDF_PART_BYTES) return new Response("Morceau trop gros.", { status: 413 });
  // Le premier morceau doit bien être un PDF (signature « %PDF »).
  if (part === 0 && String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return new Response("Ce fichier n'est pas un PDF.", { status: 400 });
  await savePart(`${user.id}.${file}`, part, bytes);
  return new Response(null, { status: 204 });
}
