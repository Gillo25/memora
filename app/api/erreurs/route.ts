import { streamText, type ModelMessage } from "ai";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { aiModel, tutorRules, streamToResponse, aiErrorResponse } from "@/lib/ai";

export const maxDuration = 60;

const MAX_IMAGE_BYTES = 3_000_000;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const level = user.level ?? "co";

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 6000).trim() : "";
  const subject = typeof body?.subject === "string" ? body.subject.slice(0, 60) : "";
  let image: { data: string; mediaType: string } | null = null;
  if (typeof body?.image === "string") {
    const m = body.image.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
    if (!m || !IMAGE_TYPES.includes(m[1])) return new Response("Format d'image non pris en charge (PNG, JPEG, WebP).", { status: 400 });
    if ((m[2].length * 3) / 4 > MAX_IMAGE_BYTES) return new Response("Image trop lourde (3 Mo maximum).", { status: 400 });
    image = { data: m[2], mediaType: m[1] };
  }
  if (!text && !image) return new Response("Colle ton exercice ou ajoute une photo.", { status: 400 });

  const content: Extract<ModelMessage, { role: "user" }>["content"] = [
    {
      type: "text",
      text: `Voici un exercice que j'ai fait${subject ? ` en ${subject}` : ""}. Aide-moi à comprendre mes erreurs.\n\n${text || "(voir la photo)"}`,
    },
  ];
  if (image) content.push({ type: "image", image: image.data, mediaType: image.mediaType });

  try {
    const result = streamText({
      model: aiModel(),
      system: `${tutorRules(level)}

TÂCHE : l'élève importe un exercice qu'il a déjà fait (texte ou photo). Analyse-le question par question :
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
