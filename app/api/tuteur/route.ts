import { streamText } from "ai";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { getArticle, articleText, isSource, SOURCES } from "@/lib/sources";
import { aiModel, tutorRules, sanitizeMessages, streamToResponse, aiErrorResponse } from "@/lib/ai";

export const maxDuration = 60;
// Serveur à Francfort, plus proche des élèves genevois
export const preferredRegion = "fra1";

export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return new Response("Connexion requise.", { status: 401 });

  const body = await req.json().catch(() => null);
  const messages = sanitizeMessages(body?.messages);
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return new Response("Message manquant.", { status: 400 });
  }
  const level = user.level ?? (body?.level === "co" ? "co" : "primaire");

  let context = "Aucun texte n'est ouvert : aide l'élève de manière générale, sans faire ses exercices.";
  if (typeof body?.source === "string" && isSource(body.source) && typeof body?.page === "string") {
    const article = await getArticle(body.source, body.page.slice(0, 200));
    if (article) {
      context = `L'élève lit en ce moment ce texte de sa bibliothèque Memora (source : ${SOURCES[article.source].label}, ${SOURCES[article.source].audience}). Appuie-toi dessus et cite le titre de la section à relire quand c'est utile.

<texte>
${articleText(article)}
</texte>`;
    }
  }

  try {
    const result = streamText({
      model: aiModel(),
      reasoning: "none", // réponse directe, sans phase de réflexion : beaucoup plus rapide
      system: `${tutorRules(level)}\n\n${context}`,
      messages,
      maxOutputTokens: 600,
    });
    return await streamToResponse(result);
  } catch (e) {
    return aiErrorResponse(e);
  }
}
