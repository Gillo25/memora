import { cookies } from "next/headers";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { readToken } from "@/lib/session";
import { classesFor } from "@/lib/directory";
import { PDF_FOLDER, PDF_MAX_BYTES, persistent } from "@/lib/pdfbooks";

/**
 * Donne au navigateur de l'enseignant l'autorisation d'envoyer un PDF directement dans le stockage privé
 * (les gros fichiers scannés ne passent pas par notre serveur).
 * Le fichier doit aller dans le dossier d'une de ses classes.
 */
export async function POST(req: Request) {
  if (!persistent) return Response.json({ error: "Le stockage n'est pas activé." }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const user = readToken((await cookies()).get("memora_session")?.value);
        if (!user || (user.role !== "enseignant" && user.role !== "admin")) throw new Error("Réservé aux enseignants.");
        const classes = await classesFor(user);
        const ok = classes.some((c) => pathname.startsWith(`${PDF_FOLDER}${c.id}/`)) && pathname.toLowerCase().endsWith(".pdf");
        if (!ok) throw new Error("Classe non autorisée.");
        return {
          allowedContentTypes: ["application/pdf"],
          maximumSizeInBytes: PDF_MAX_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Envoi refusé." }, { status: 400 });
  }
}
