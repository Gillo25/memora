import { streamText } from "ai";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { getArticle, articleText, isSource, SOURCES } from "@/lib/sources";
import { aiModel, levelLabel, streamToResponse, aiErrorResponse } from "@/lib/ai";

export const maxDuration = 60;
// Serveur à Francfort, plus proche des élèves genevois
export const preferredRegion = "fra1";

const TYPES: Record<string, string> = {
  exercices: "6 exercices progressifs (du plus facile au plus difficile), avec des questions de compréhension et d'application",
  quiz: "un quiz de 8 questions à choix multiple (4 propositions chacune)",
  fiche: "une fiche de révision claire : notions clés, définitions et 3 questions pour vérifier",
  questions: "5 questions de lecture qui obligent à retourner dans le texte, en indiquant pour chacune la section à relire",
};

export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return new Response("Connexion requise.", { status: 401 });
  if (user.role !== "enseignant" && user.role !== "admin") return new Response("Réservé aux enseignants.", { status: 403 });

  const body = await req.json().catch(() => null);
  const level = body?.level === "co" ? "co" : "primaire";
  const type = typeof body?.type === "string" && TYPES[body.type] ? body.type : "exercices";
  const consigne = typeof body?.consigne === "string" ? body.consigne.slice(0, 500) : "";
  if (typeof body?.source !== "string" || !isSource(body.source) || typeof body?.page !== "string") {
    return new Response("Choisissez une ressource.", { status: 400 });
  }
  const article = await getArticle(body.source, body.page.slice(0, 200));
  if (!article) return new Response("Ressource introuvable.", { status: 404 });

  try {
    const result = streamText({
      model: aiModel(),
      reasoning: "none", // réponse directe, sans phase de réflexion : beaucoup plus rapide
      system: `Tu aides un·e enseignant·e de l'école obligatoire du canton de Genève à préparer du matériel pédagogique avec Memora.
Le matériel est destiné à ${levelLabel(level)}. Écris en français, avec un vocabulaire adapté à cet âge.
Base-toi uniquement sur le texte fourni ; n'invente pas de faits qui n'y sont pas.
Format : un titre, une courte consigne pour l'élève, puis le contenu numéroté. Ajoute à la fin une section « Corrigé pour l'enseignant·e » séparée par une ligne "---" (ce corrigé ne sera jamais montré aux élèves par l'assistant).
Mise en forme simple : titres avec "## ", listes avec "- " ou "1. ", **gras** si utile. Pas de tableaux.`,
      prompt: `Prépare ${TYPES[type]} à partir de ce texte (source : ${SOURCES[article.source].label}).${consigne ? `\nDemande particulière de l'enseignant·e : ${consigne}` : ""}

<texte>
${articleText(article, 12000)}
</texte>`,
      maxOutputTokens: 5000, // assez pour un quiz complet et son corrigé
    });
    return await streamToResponse(result);
  } catch (e) {
    return aiErrorResponse(e);
  }
}
