import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/session";
import { findBadWord } from "@/lib/moderation";
import { addMessage, contactFor, markSeen, personalInfoError, readMessages, seenBy } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** Nouveaux messages d'une conversation (à partir du n-ième) ; marque la conversation comme lue. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const q = new URL(req.url).searchParams;
  const contact = await contactFor(user, q.get("conv") ?? "");
  if (!contact) return new Response("Conversation introuvable.", { status: 404 });
  const after = Math.max(0, Number(q.get("after")) || 0);
  const [{ messages, total }, otherSeen, mySeen] = await Promise.all([
    readMessages(contact.conv, after),
    seenBy(contact.otherId, contact.conv),
    seenBy(user.id, contact.conv),
  ]);
  if (total !== mySeen) await markSeen(user.id, contact.conv, total);
  return Response.json({ messages, total, otherSeen }, { headers: { "Cache-Control": "no-store" } });
}

/** Envoie un message. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const body = await req.json().catch(() => null);
  const contact = await contactFor(user, typeof body?.conv === "string" ? body.conv : "");
  if (!contact) return new Response("Conversation introuvable.", { status: 404 });
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (!text) return new Response("Le message est vide.", { status: 400 });
  const word = findBadWord(text);
  const bad = word ? `Le message contient un mot inapproprié (« ${word} »). Merci de rester courtois et professionnel.` : personalInfoError(text);
  if (bad) return new Response(bad, { status: 400 });

  const msg = { id: randomUUID(), from: user.id, fromName: user.name, text, at: new Date().toISOString() };
  const total = await addMessage(contact.conv, msg);
  await markSeen(user.id, contact.conv, total);
  return Response.json({ message: msg, total });
}
