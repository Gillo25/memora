import { streamText, type ModelMessage } from "ai";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { aiModel, tutorRules, streamToResponse, aiErrorResponse } from "@/lib/ai";

export const maxDuration = 60;
// Serveur à Francfort, plus proche des élèves genevois
export const preferredRegion = "fra1";

const MAX_IMAGES = 10;
const MAX_FILES = 10;
const MAX_IMAGE_BYTES = 3_000_000;
const MAX_PDF_BYTES = 1_500_000;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

type Part = Extract<ModelMessage, { role: "user" }>["content"] extends (infer T)[] | string ? T : never;

export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const level = user.level ?? "co";

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 6000).trim() : "";
  const subject = typeof body?.subject === "string" ? body.subject.slice(0, 60) : "";

  // Photos (10 maximum)
  const rawImages: unknown[] = Array.isArray(body?.images) ? body.images : typeof body?.image === "string" ? [body.image] : [];
  if (rawImages.length > MAX_IMAGES) return new Response(`${MAX_IMAGES} photos maximum.`, { status: 400 });
  const images: { data: string; mediaType: string }[] = [];
  for (const img of rawImages) {
    const m = typeof img === "string" ? img.match(/^data:(image\/[a-z+]+);base64,(.+)$/) : null;
    if (!m || !IMAGE_TYPES.includes(m[1])) return new Response("Format d'image non pris en charge (PNG, JPEG, WebP).", { status: 400 });
    if ((m[2].length * 3) / 4 > MAX_IMAGE_BYTES) return new Response("Une image est trop lourde (3 Mo maximum).", { status: 400 });
    images.push({ data: m[2], mediaType: m[1] });
  }

  // Fichiers PDF ou texte (10 maximum)
  const rawFiles: unknown[] = Array.isArray(body?.files) ? body.files : [];
  if (rawFiles.length > MAX_FILES) return new Response(`${MAX_FILES} fichiers maximum.`, { status: 400 });
  const pdfs: { data: string; name: string }[] = [];
  const texts: { data: string; name: string }[] = [];
  for (const f of rawFiles as { name?: unknown; mediaType?: unknown; data?: unknown }[]) {
    const name = typeof f?.name === "string" ? f.name.slice(0, 120) : "fichier";
    if (f?.mediaType === "application/pdf" && typeof f.data === "string") {
      const m = f.data.match(/^data:application\/pdf;base64,(.+)$/);
      if (!m) return new Response(`« ${name} » n'est pas un PDF valide.`, { status: 400 });
      if ((m[1].length * 3) / 4 > MAX_PDF_BYTES) return new Response(`« ${name} » est trop lourd (1,5 Mo maximum).`, { status: 400 });
      pdfs.push({ data: m[1], name });
    } else if (f?.mediaType === "text/plain" && typeof f.data === "string") {
      texts.push({ data: f.data.slice(0, 20_000), name });
    } else {
      return new Response(`« ${name} » : seuls les PDF et les fichiers texte sont acceptés.`, { status: 400 });
    }
  }

  if (!text && !images.length && !pdfs.length && !texts.length) {
    return new Response("Colle ton exercice, ajoute une photo ou un fichier.", { status: 400 });
  }

  const intro = `Voici un exercice que j'ai fait${subject ? ` en ${subject}` : ""}. Aide-moi à comprendre mes erreurs.`;
  const attached = [
    images.length ? `${images.length} photo(s)` : "",
    pdfs.length ? `${pdfs.length} PDF` : "",
    texts.length ? `${texts.length} fichier(s) texte` : "",
  ].filter(Boolean).join(", ");
  const textFiles = texts.map((t) => `\n\n--- Fichier « ${t.name} » ---\n${t.data}`).join("");
  const content: Part[] = [
    { type: "text", text: `${intro}\n\n${text || `(voir les documents joints : ${attached})`}${textFiles}` },
  ];
  for (const img of images) content.push({ type: "image", image: img.data, mediaType: img.mediaType });
  for (const pdf of pdfs) content.push({ type: "file", data: pdf.data, mediaType: "application/pdf", filename: pdf.name });

  try {
    const result = streamText({
      model: aiModel(),
      reasoning: "none", // réponse directe, sans phase de réflexion : beaucoup plus rapide
      system: `${tutorRules(level)}

TÂCHE : l'élève importe un exercice qu'il a déjà fait (texte, photos ou fichiers). Analyse-le question par question :
- Pour chaque réponse juste : dis-le en une phrase.
- Pour chaque réponse fausse ou incomplète : explique la nature de l'erreur (confusion de notions, erreur de calcul, oubli…), donne UN indice ou une question pour qu'il corrige lui-même, et indique quelle notion ou quel type de passage de son manuel relire. N'écris jamais la bonne réponse.
- Si l'exercice n'a pas encore été fait (questions sans réponses), ne le résous pas : propose de commencer par la première question avec un indice.
- Termine par une phrase d'encouragement et une question pour continuer.
- Si la photo est illisible, dis-le et demande une photo plus nette.
Tu peux dépasser 150 mots ici si l'exercice a plusieurs questions, mais reste concis (350 mots maximum).`,
      messages: [{ role: "user", content }],
      maxOutputTokens: 900,
    });
    return await streamToResponse(result);
  } catch (e) {
    return aiErrorResponse(e);
  }
}
