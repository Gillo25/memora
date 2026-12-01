import Shell from "@/components/Shell";
import Generator from "./Generator";
import { requireUser } from "@/lib/session";
import { CATALOG } from "@/lib/catalog";
import { classesFor } from "@/lib/directory";

export default async function CreerPage() {
  const user = await requireUser(["enseignant", "admin"]);
  const defaultLevel = user.classLabel?.includes("P") ? "primaire" : "co";
  return (
    <Shell user={user} active="/enseignant/creer">
      <div className="stack" style={{ gap: 6 }}>
        <h1>Créer une activité avec l'IA</h1>
        <p className="muted">Choisissez une ressource de la bibliothèque : l'IA prépare le matériel à partir du texte. Relisez toujours avant de le donner aux élèves.</p>
      </div>
      <Generator catalog={CATALOG.map((b) => ({ page: b.page, title: b.title, source: b.source, subject: b.subject, levels: b.levels }))} defaultLevel={defaultLevel} classes={await classesFor(user)} />
    </Shell>
  );
}
