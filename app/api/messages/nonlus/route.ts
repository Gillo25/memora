import { currentUser } from "@/lib/session";
import { unreadTotal } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** Nombre de messages non lus : sert à mettre à jour la pastille du menu. */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ stamp: "0" });
  return Response.json({ stamp: String(await unreadTotal(user)) }, { headers: { "Cache-Control": "no-store" } });
}
