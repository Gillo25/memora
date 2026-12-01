import Shell from "@/components/Shell";
import ErrorHelper from "./ErrorHelper";
import { requireUser } from "@/lib/session";

export default async function AidePage() {
  const user = await requireUser(["eleve"]);
  return (
    <Shell user={user} active="/eleve/aide">
      <div className="stack" style={{ gap: 6 }}>
        <h1>Comprendre mes erreurs</h1>
        <p className="muted">Colle ton exercice déjà fait, ou ajoute des photos (10 max) ou des fichiers PDF (10 max). L'assistant t'explique tes erreurs et te montre où chercher, sans te donner la correction.</p>
      </div>
      <ErrorHelper />
    </Shell>
  );
}
