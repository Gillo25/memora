import { findBadWord } from "@/lib/moderation";
import { cookies } from "next/headers";
import { readToken } from "@/lib/session";
import { getAccount, getClass, saveClass } from "@/lib/directory";

/** Créer une classe (ou changer son titulaire). */
export async function POST(req: Request) {
  const u = readToken((await cookies()).get("memora_session")?.value);
  const me = u && u.role === "admin" ? await getAccount(u.id) : null;
  if (!me || !me.active) return new Response("Réservé à l'administration.", { status: 403 });
  const body = await req.json().catch(() => ({}));
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 60) : "";
  const level = body.level === "co" ? "co" : body.level === "primaire" ? "primaire" : null;
  if (label.length < 2 || !level) return new Response("Indique le nom de la classe et le niveau.", { status: 400 });
  if (findBadWord(label)) return new Response("Ce nom de classe contient un mot inapproprié.", { status: 400 });
  const teacher = typeof body.teacherId === "string" && body.teacherId ? await getAccount(body.teacherId) : null;
  if (body.teacherId && (!teacher || teacher.role !== "enseignant")) return new Response("Titulaire invalide.", { status: 400 });
  const id = typeof body.id === "string" && body.id ? body.id : label.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const existing = await getClass(id);
  if (existing && !body.id) return new Response("Une classe avec ce nom existe déjà.", { status: 400 });
  const c = { id, label, level, teacherId: teacher?.id ?? existing?.teacherId ?? "", createdAt: existing ? undefined : new Date().toISOString() } as const;
  await saveClass({ ...c });
  if (teacher && teacher.classId !== id) {
    const { saveAccount } = await import("@/lib/directory");
    await saveAccount({ ...teacher, classId: id });
  }
  return Response.json({ class: c });
}
