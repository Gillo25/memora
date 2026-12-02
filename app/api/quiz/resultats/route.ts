import { currentUser } from "@/lib/session";
import { getShare } from "@/lib/shares";
import { resultsFor } from "@/lib/quiz";

/** Petit « tampon » qui change quand un élève rend le quiz : la page des résultats se met à jour toute seule. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || (user.role !== "enseignant" && user.role !== "admin")) return new Response(null, { status: 403 });
  const share = await getShare(new URL(req.url).searchParams.get("id") ?? "");
  if (!share || (user.role !== "admin" && share.teacherId !== user.id)) return new Response(null, { status: 404 });
  const results = await resultsFor(share.id);
  return Response.json({ stamp: `${results.length}:${results.map((r) => r.submittedAt).sort().pop() ?? ""}` }, { headers: { "Cache-Control": "no-store" } });
}
