import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { search, isSource } from "@/lib/sources";

export async function GET(req: Request) {
  const user = readToken((await cookies()).get("memora_session")?.value);
  if (!user) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const s = url.searchParams.get("source") ?? "vikidia";
  if (!q || !isSource(s)) return Response.json({ results: [] });
  try {
    return Response.json({ results: await search(s, q, 8) });
  } catch (e) {
    console.error("recherche", e);
    return Response.json({ error: "La recherche ne répond pas pour le moment." }, { status: 502 });
  }
}
