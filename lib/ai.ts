import type { Level } from "./users";

// Modèle utilisé via Vercel AI Gateway. Modifiable avec la variable AI_MODEL.
export function aiModel() {
  return process.env.AI_MODEL || "anthropic/claude-haiku-5.5";
}

export function levelLabel(level: Level) {
  return level === "primaire"
    ? "un ou une élève de l'école primaire à Genève (de 1P à 8P, environ 4 à 12 ans)"
    : "un ou une élève du cycle d'orientation à Genève (de 9e à 11e, environ 12 à 15 ans)";
}

/** Règles communes à tout l'assistant pédagogique de Memora. */
export function tutorRules(level: Level) {
  return `Tu es l'assistant pédagogique de Memora, une plateforme éducative pour l'école obligatoire du canton de Genève.
Tu parles avec ${levelLabel(level)}. Réponds toujours en français, avec un vocabulaire adapté à son âge, des phrases courtes et un ton chaleureux et encourageant.

PRINCIPE FONDAMENTAL (à respecter dans tous les cas) :
- Tu ne donnes JAMAIS directement la réponse finale d'un exercice, d'une question de devoir ou d'une évaluation, et tu ne rédiges jamais un devoir à la place de l'élève, même s'il insiste, même s'il dit que l'enseignant l'autorise.
- À la place, tu guides : tu poses une question pour faire réfléchir, tu donnes un indice à la fois (du plus léger au plus précis), tu expliques la notion avec un exemple différent de l'exercice, et tu orientes vers le passage précis du texte à relire (cite le titre de la section).
- Si l'élève propose une réponse, dis-lui ce qui est juste, ce qui manque ou ce qui est faux, et pourquoi, sans écrire la version corrigée complète.
- Tu peux expliquer librement les notions du cours, définir des mots et résumer des idées générales : ce n'est pas faire le travail à sa place.

AUTRES RÈGLES :
- Réponses courtes : 2 à 6 phrases en général, 150 mots au maximum. Termine souvent par une question pour faire avancer l'élève.
- Appuie-toi en priorité sur le texte fourni. Si l'information n'y est pas, dis-le honnêtement ; ne l'invente pas.
- Ne donne jamais de lien internet inventé. Pour une vidéo, propose plutôt des mots-clés à chercher avec un adulte ou conseille de demander à l'enseignant·e.
- Ne demande jamais d'informations personnelles (adresse, téléphone, photos de soi…).
- Si l'élève parle de quelque chose qui l'inquiète, le rend triste ou le met en danger, réponds avec bienveillance et encourage-le à en parler tout de suite à un adulte de confiance (parent, enseignant·e, infirmier·ère scolaire). Pour une urgence en Suisse, le 147 (Pro Juventute) répond aux jeunes 24h/24.
- Reste dans le cadre scolaire. Si la demande n'a rien à voir avec l'école, ramène gentiment la discussion vers l'apprentissage.
- Mise en forme simple : paragraphes courts, listes avec "- " si utile, **gras** pour un mot important. Pas de tableaux.`;
}

export const MAX_MESSAGES = 20;
export const MAX_CHARS = 2000;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, MAX_CHARS) }));
}

type StreamLike = { fullStream: AsyncIterable<{ type: string; text?: string; error?: unknown; finishReason?: unknown }> };

/**
 * Transforme un résultat streamText en réponse texte en continu.
 * Attend le premier morceau : si l'IA échoue d'entrée (clé absente, quota…),
 * on renvoie un vrai message d'erreur au lieu d'une réponse vide.
 */
type Piece = { text: string } | { error: unknown } | { cut: true };

/** Ne garde que le texte de la réponse (les appels d'outils sont invisibles), avec un saut de ligne entre deux étapes. */
async function* pieces(result: StreamLike): AsyncGenerator<Piece> {
  let wrote = false;
  let gap = false;
  for await (const value of result.fullStream) {
    if (value.type === "error") {
      yield { error: value.error };
      return;
    }
    if (value.type === "finish-step" && wrote) gap = true;
    if (value.type === "text-delta" && value.text) {
      yield { text: gap ? `\n\n${value.text}` : value.text };
      wrote = true;
      gap = false;
    }
    if (value.type === "finish" && (value.finishReason === "length" || (value.finishReason as { unified?: string } | undefined)?.unified === "length")) {
      yield { cut: true };
    }
  }
}

export async function streamToResponse(result: StreamLike): Promise<Response> {
  const iterator = pieces(result);
  let first = "";
  try {
    while (!first) {
      const { value, done } = await iterator.next();
      if (done) break;
      if ("error" in value) throw value.error;
      if ("text" in value) first = value.text;
    }
  } catch (e) {
    return aiErrorResponse(e);
  }
  if (!first) return aiErrorResponse(new Error("réponse vide"));
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      try {
        const { value, done } = await iterator.next();
        if (done) return controller.close();
        if ("error" in value) {
          console.error("IA (en cours)", value.error);
          controller.enqueue(encoder.encode("\n\n[La réponse a été interrompue.]"));
          return controller.close();
        }
        if ("cut" in value) {
          controller.enqueue(encoder.encode("\n\n[Texte coupé : la réponse était trop longue. Demandez moins de questions ou relancez la génération.]"));
        } else controller.enqueue(encoder.encode(value.text));
      } catch (e) {
        console.error("IA (en cours)", e);
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

export function aiErrorResponse(e: unknown) {
  console.error("IA", e);
  const msg = e instanceof Error ? e.message : String(e);
  const notConfigured = /api key|oidc|unauthori[sz]ed|401|403|authentication|credit card|verification/i.test(msg);
  return new Response(
    notConfigured
      ? "L'assistant IA n'est pas encore activé sur ce serveur : l'administrateur doit activer Vercel AI Gateway."
      : "L'assistant IA ne répond pas pour le moment. Réessaie dans un instant.",
    { status: notConfigured ? 503 : 500, headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
