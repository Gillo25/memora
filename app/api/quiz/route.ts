import { cookies } from "next/headers";
import { generateText, Output } from "ai";
import { readToken } from "@/lib/session";
import { aiModel, aiErrorResponse, levelLabel } from "@/lib/ai";
import { getArticle, articleText, isSource, SOURCES } from "@/lib/sources";
import { quizSchema, cleanQuiz } from "@/lib/quiz";

export const maxDuration = 60;
// Serveur à Francfort, plus proche des élèves genevois
export const preferredRegion = "fra1";

/** Génère un quiz interactif (questions à choix multiples) à partir d'un texte de la bibliothèque. */
export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return new Response("Réservé aux enseignants.", { status: 403 });
  const body = await req.json().catch(() => null);
  const level = body?.level === "co" ? "co" : "primaire";
  const count = Math.min(15, Math.max(3, Number(body?.count) || 8));
  const consigne = typeof body?.consigne === "string" ? body.consigne.slice(0, 500) : "";
  if (typeof body?.source !== "string" || !isSource(body.source) || typeof body?.page !== "string") {
    return new Response("Choisissez une ressource.", { status: 400 });
  }
  const article = await getArticle(body.source, body.page.slice(0, 200));
  if (!article) return new Response("Ressource introuvable.", { status: 404 });

  try {
    const { output } = await generateText({
      model: aiModel(),
      reasoning: "none",
      output: Output.object({ schema: quizSchema }),
      system: `Tu prépares un quiz à choix multiples pour ${levelLabel(level)} de l'école obligatoire du canton de Genève.
Écris en français, avec un vocabulaire adapté à cet âge.
Base-toi uniquement sur le texte fourni : chaque bonne réponse doit se trouver dans le texte.
Chaque question a 4 propositions courtes et plausibles, dont une seule est juste. Varie la position de la bonne réponse.
L'explication dit en une ou deux phrases pourquoi c'est la bonne réponse, en renvoyant au texte.`,
      prompt: `Prépare un quiz de ${count} questions à partir de ce texte (source : ${SOURCES[article.source].label}).${consigne ? `\nDemande particulière de l'enseignant·e : ${consigne}` : ""}

<texte>
${articleText(article, 12000)}
</texte>`,
      maxOutputTokens: 5000,
    });
    const quiz = cleanQuiz(output);
    if (!quiz) return new Response("L'IA n'a pas produit de quiz valable. Réessayez.", { status: 502 });
    return Response.json({ quiz });
  } catch (e) {
    return aiErrorResponse(e);
  }
}
