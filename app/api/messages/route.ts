import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/session";
import { findBadWord } from "@/lib/moderation";
import type { User } from "@/lib/users";
import {
  addMessage,
  contactFor,
  convParts,
  deleteConversation,
  markSeen,
  personalInfoError,
  readMessages,
  seenBy,
  updateMessage,
} from "@/lib/messages";

export const dynamic = "force-dynamic";

/** Vérifie un texte : pas d'insulte, pas de numéro ni d'e-mail. */
function textError(text: string) {
  if (!text) return "Le message est vide.";
  const word = findBadWord(text);
  if (word) return `Le message contient un mot inapproprié (« ${word} »). Merci de rester courtois et professionnel.`;
  return personalInfoError(text);
}

/** L'utilisateur peut-il voir cette conversation ? Parent et enseignant concernés, ou administrateur. */
async function access(user: User, conv: string) {
  if (user.role === "admin") return /^[^~]+~[^~]+$/.test(conv) ? { conv, otherId: convParts(conv).parentId, admin: true } : null;
  const c = await contactFor(user, conv);
  return c ? { conv: c.conv, otherId: c.otherId, admin: false } : null;
}

/** Nouveaux messages d'une conversation (à partir du n-ième) ; marque la conversation comme lue. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const q = new URL(req.url).searchParams;
  const a = await access(user, q.get("conv") ?? "");
  if (!a) return new Response("Conversation introuvable.", { status: 404 });
  const after = Math.max(0, Number(q.get("after")) || 0);
  const [{ messages, total, rev }, otherSeen, mySeen] = await Promise.all([
    readMessages(a.conv, after),
    a.admin ? Promise.resolve(0) : seenBy(a.otherId, a.conv),
    a.admin ? Promise.resolve(0) : seenBy(user.id, a.conv),
  ]);
  if (!a.admin && total !== mySeen) await markSeen(user.id, a.conv, total);
  return Response.json({ messages, total, rev, otherSeen }, { headers: { "Cache-Control": "no-store" } });
}

/** Envoie un message (parent ou enseignant de la conversation). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const body = await req.json().catch(() => null);
  const contact = await contactFor(user, typeof body?.conv === "string" ? body.conv : "");
  if (!contact) return new Response("Conversation introuvable.", { status: 404 });
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
  const bad = textError(text);
  if (bad) return new Response(bad, { status: 400 });

  const msg = { id: randomUUID(), from: user.id, fromName: user.name, text, at: new Date().toISOString() };
  const total = await addMessage(contact.conv, msg);
  await markSeen(user.id, contact.conv, total);
  return Response.json({ message: msg, total });
}

/** Modifie son propre message. */
export async function PATCH(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const body = await req.json().catch(() => null);
  const contact = await contactFor(user, typeof body?.conv === "string" ? body.conv : "");
  if (!contact) return new Response("Conversation introuvable.", { status: 404 });
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
  const bad = textError(text);
  if (bad) return new Response(bad, { status: 400 });

  const r = await updateMessage(contact.conv, String(body?.id ?? ""), (m) =>
    m.from === user.id && !m.deleted ? { ...m, text, editedAt: new Date().toISOString() } : null,
  );
  if ("error" in r) return new Response(r.error === "introuvable" ? "Message introuvable." : "Vous ne pouvez modifier que vos propres messages.", { status: r.error === "introuvable" ? 404 : 403 });
  return Response.json({ message: r.message });
}

/**
 * Supprime un message (son auteur, ou l'administrateur) ;
 * sans identifiant de message : supprime toute la conversation (administrateur seulement).
 */
export async function DELETE(req: Request) {
  const user = await currentUser();
  if (!user) return new Response("Connexion requise.", { status: 401 });
  const q = new URL(req.url).searchParams;
  const a = await access(user, q.get("conv") ?? "");
  if (!a) return new Response("Conversation introuvable.", { status: 404 });
  const id = q.get("id");

  if (!id) {
    if (!a.admin) return new Response("Seule l'administration peut supprimer une conversation entière.", { status: 403 });
    await deleteConversation(a.conv);
    return new Response(null, { status: 204 });
  }
  const r = await updateMessage(a.conv, id, (m) =>
    a.admin || (m.from === user.id && !m.deleted) ? { ...m, text: "", editedAt: undefined, deleted: a.admin ? "admin" : "auteur" } : null,
  );
  if ("error" in r) return new Response(r.error === "introuvable" ? "Message introuvable." : "Vous ne pouvez supprimer que vos propres messages.", { status: r.error === "introuvable" ? 404 : 403 });
  return Response.json({ message: r.message });
}
