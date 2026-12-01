import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { sharesForStudent } from "@/lib/shares";

export const dynamic = "force-dynamic";

/** Empreinte des partages visibles par l'élève : change dès qu'un devoir est ajouté ou annulé. */
export async function GET() {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user || user.role !== "eleve") return new Response("Connexion requise.", { status: 401 });
  const shares = await sharesForStudent(user).catch(() => []);
  return Response.json({ stamp: shares.map((s) => s.id).join(",") }, { headers: { "Cache-Control": "no-store" } });
}
