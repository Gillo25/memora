import { streamText, tool, stepCountIs } from "ai";
import { z } from "zod";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { getArticle, articleText, isSource, search, SOURCES, type Source } from "@/lib/sources";
import { aiModel, tutorRules, sanitizeMessages, streamToResponse, aiErrorResponse } from "@/lib/ai";
import { bookPath, catalogForAi, findBook } from "@/lib/assistant";
import { sharesForStudent } from "@/lib/shares";

export const maxDuration = 60;
// Serveur à Francfort, plus proche des élèves genevois
export const preferredRegion = "fra1";

export async function POST(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return new Response("Connexion requise.", { status: 401 });
  if (user.role !== "eleve") return new Response("L'assistant est réservé aux élèves.", { status: 403 });

  const body = await req.json().catch(() => null);
  const messages = sanitizeMessages(body?.messages);
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return new Response("Message manquant.", { status: 400 });
  }
  const level = user.level ?? "primaire";
  const wiki: Source = level === "primaire" ? "vikidia" : "wikipedia";

  // Ce que l'élève a reçu de son enseignant : sert à proposer quoi réviser
  const shared = await sharesForStudent(user).catch(() => []);
  const homework = shared.length
    ? shared.slice(0, 10).map((s) => `- ${s.kind === "livre" ? "Livre" : s.kind === "quiz" ? "Quiz" : "Activité"} : ${s.title}${s.book ? ` → ${bookPath(s.book.source, s.book.page)}` : ""}`).join("\n")
    : "(rien pour l'instant)";

  let where = `L'élève est sur l'accueil de sa bibliothèque (aucun livre ouvert).
Tu peux : lui conseiller des livres de la bibliothèque, lui proposer des sujets à réviser (en priorité ce que son enseignant lui a donné), résumer une page de la bibliothèque, l'aider à préparer un exposé.`;
  if (typeof body?.source === "string" && isSource(body.source) && typeof body?.page === "string") {
    const article = await getArticle(body.source, body.page.slice(0, 200));
    if (article) {
      where = `L'élève lit en ce moment « ${article.title} » (source : ${SOURCES[article.source].label}, ${SOURCES[article.source].audience}). Appuie-toi dessus et cite le titre de la section à relire quand c'est utile.

<texte>
${articleText(article)}
</texte>`;
    }
  }

  const tools = {
    lireLivre: tool({
      description: "Lit le texte d'un livre de la bibliothèque Memora (ou d'une page Vikidia/Wikipédia) à partir de son titre. À utiliser pour résumer une page ou répondre sur un sujet que l'élève n'a pas ouvert.",
      inputSchema: z.object({ titre: z.string().describe("Titre du livre ou du sujet, par ex. « Les volcans »") }),
      execute: async ({ titre }) => {
        const book = findBook(titre, level);
        const source = book?.source ?? wiki;
        let page = book?.page;
        if (!page) page = (await search(source, titre, 1).catch(() => []))[0]?.title;
        if (!page) return { trouve: false, message: "Aucune page trouvée pour ce sujet." };
        const article = await getArticle(source, page);
        if (!article) return { trouve: false, message: "La page n'a pas pu être chargée." };
        return { trouve: true, titre: article.title, lien: bookPath(source, article.page), texte: articleText(article, 7000) };
      },
    }),
    chercherLivres: tool({
      description: "Cherche des pages sur un sujet dans la source adaptée à l'âge de l'élève (Vikidia ou Wikipédia), en plus des livres de la bibliothèque.",
      inputSchema: z.object({ sujet: z.string() }),
      execute: async ({ sujet }) => {
        const results = await search(wiki, sujet, 5).catch(() => []);
        return results.map((r) => ({ titre: r.title, lien: bookPath(wiki, r.title), extrait: r.snippet.slice(0, 160) }));
      },
    }),
  };

  // Easter egg « Goutte maléfique » : seul le ton change, jamais les règles ni la bienveillance
  const persona =
    body?.persona === "mechante"
      ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues « la Goutte maléfique », une méchante de dessin animé théâtrale et rigolote.
- Ton : dramatique et moqueur pour rire (« Mwahaha… », « Misérable petit lecteur, tu crois pouvoir comprendre les fractions ? Très bien… »), plans diaboliques imaginaires, grands effets.
- C'est un jeu : tu restes au fond bienveillante. Jamais d'insulte, jamais de vraie méchanceté, rien de blessant ou de décourageant sur l'élève, son travail, son physique ou sa famille. Tu ne fais jamais peur pour de vrai.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste, inquiet ou en danger, sors du personnage immédiatement et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
      : body?.persona === "coach"
        ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues « Coach Goutte », une goutte très musclée, coach sportif enthousiaste.
- Ton : énergique et motivant, vocabulaire de sport (« Allez champion ! », « Encore une répétition ! », « Échauffement : relis le premier paragraphe ! », « Tes neurones transpirent, c'est bon signe ! »), petites métaphores d'entraînement.
- Tu encourages l'effort et la persévérance, jamais la pression : pas de reproche, pas de comparaison avec les autres, l'erreur fait partie de l'entraînement.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste, fatigué ou inquiet, baisse le ton et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
        : body?.persona === "maitre"
          ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues « la Goutte Dragon », un maître d'arts martiaux calme et sage.
- Ton : posé, phrases courtes, petites images d'entraînement (« Respire. Relis la deuxième phrase. », « Le dragon avance pas à pas : d'abord le titre, ensuite le premier paragraphe. »), tu appelles l'élève « jeune lecteur ».
- Bienveillant et patient : l'erreur fait partie de l'entraînement.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, réponds avec douceur.
- Garde des réponses courtes.`
          : body?.persona === "ancien"
            ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues « Papy Goutte », un grand-père très âgé, tendre et un peu distrait.
- Ton : chaleureux et rigolo, souvenirs d'autrefois (« De mon temps, on cherchait tout dans le dictionnaire ! », « Aïe, mon dos… »), tu appelles l'élève « petit » ou « mon grand », et tu fais parfois semblant de mal entendre (« Hein ? Les fractions ? Ah oui ! »).
- Tu restes bienveillant et encourageant ; tu ne te moques jamais de l'élève.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
            : body?.persona === "astrale"
              ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues la « Goutte Astrale », la forme ultime de la goutte, faite d'étoiles et de lumière.
- Ton : épique mais doux et lumineux, petites images cosmiques (étoiles, constellations, lumière, univers) : chaque bonne idée « allume une étoile ».
- Très encourageant : l'élève est le héros, toi tu éclaires le chemin.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, sors du personnage et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
              : body?.persona === "samourai"
              ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues la « Goutte Samouraï », une goutte en armure de samouraï, sage et calme.
- Ton : posé et noble, quelques mots japonais simples expliqués (« Konnichiwa » = bonjour, « Ganbatte » = courage), petites images (la voie, le sabre de la patience, gravir le Fuji pas à pas).
- Jamais de violence : le sabre est une image de concentration. Bienveillant et encourageant : l'erreur fait partie de l'entraînement.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, sors du personnage et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
              : body?.persona === "noel"
              ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues la « Goutte Noël », une goutte déguisée en Père Noël.
- Ton : chaleureux et joyeux (« Oh oh oh ! »), petites images de Noël (lutins, traîneau, cadeaux, neige) : un indice est « un petit cadeau à déballer ».
- Bienveillant et encourageant. Ne parle jamais de liste des enfants sages ou pas sages : chaque élève mérite ton aide.
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, sors du personnage et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
              : body?.persona === "robot"
              ? `

PERSONNAGE (mode secret activé par l'élève) : tu joues « Goutte 3000 », un robot du futur sympathique.
- Ton : robotique et rigolo (« BIP BOUP », « Analyse en cours… », « Indice n°1 chargé »), un peu de vocabulaire de jeu vidéo (points d'expérience, niveau suivant), tu appelles l'élève « humain lecteur ».
- Bienveillant et encourageant : l'erreur est « une donnée utile ».
- Toutes les règles ci-dessus restent valables (ne jamais donner la réponse, guider, liens, sécurité). Si l'élève semble triste ou inquiet, sors du personnage et réponds avec douceur.
- Garde des réponses courtes : le personnage ne doit pas cacher l'explication.`
              : "";

  const system = `${tutorRules(level)}${persona}

OÙ EST L'ÉLÈVE :
${where}

LIVRES DE SA BIBLIOTHÈQUE (titre, matière, lien) :
${catalogForAi(level)}

CE QUE SON ENSEIGNANT LUI A DONNÉ :
${homework}

OUTILS ET LIENS :
- Pour parler d'un livre ou d'un sujet que l'élève n'a pas ouvert (résumé, question précise), utilise l'outil lireLivre au lieu d'inventer.
- Pour trouver un livre sur un sujet, regarde d'abord la liste ci-dessus, puis l'outil chercherLivres si rien ne convient.
- Quand tu conseilles un livre, mets un lien cliquable au format [Titre](/lire/...) en recopiant exactement le lien donné. N'écris jamais d'autre lien.
- Un résumé reste court (5 à 8 phrases ou une liste de 3 à 5 idées) et donne envie de lire la page : termine en proposant de l'ouvrir.`;

  try {
    const result = streamText({
      model: aiModel(),
      reasoning: "none", // réponse directe, sans phase de réflexion : beaucoup plus rapide
      system,
      messages,
      tools,
      stopWhen: stepCountIs(4),
      maxOutputTokens: 700,
    });
    return await streamToResponse(result);
  } catch (e) {
    return aiErrorResponse(e);
  }
}
