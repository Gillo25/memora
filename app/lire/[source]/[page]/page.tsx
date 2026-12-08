import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import TutorChat from "@/components/TutorChat";
import ReadAloud from "@/components/ReadAloud";
import AssistantDock from "@/components/AssistantDock";
import ZoomImage from "@/components/ZoomImage";
import { requireUser } from "@/lib/session";
import { getArticle, isSource, SOURCES } from "@/lib/sources";
import { homeFor } from "@/lib/users";
import { getCoverCredit } from "@/lib/covers";
import { readingSuggestions } from "@/lib/assistant";
import { CATALOG } from "@/lib/catalog";

export default async function LirePage({ params }: { params: Promise<{ source: string; page: string }> }) {
  const user = await requireUser();
  const { source, page } = await params;
  if (!isSource(source)) notFound();
  const pageTitle = decodeURIComponent(page);
  const article = await getArticle(source, pageTitle);
  const home = homeFor(user);
  const level = user.level ?? "co";

  if (!article) {
    return (
      <Shell user={user} active={home}>
        <h1>Texte introuvable</h1>
        <p className="warn">Je n'ai pas pu charger « {pageTitle} ». La source est peut-être indisponible : réessaie dans un moment.</p>
        <Link href={home} className="btn ghost" style={{ alignSelf: "flex-start" }}>← Retour</Link>
      </Shell>
    );
  }

  const src = SOURCES[article.source];
  const cover = await getCoverCredit(article.source, article.page);
  const plain = article.blocks.filter((b) => b.type !== "img").map((b) => b.text).join(". ");
  // Regroupe les éléments de liste consécutifs
  const groups: ({ kind: "list"; items: string[] } | { kind: "block"; type: string; text: string; src?: string; href?: string })[] = [];
  for (const b of article.blocks) {
    const last = groups[groups.length - 1];
    if (b.type === "li") {
      if (last && last.kind === "list") last.items.push(b.text);
      else groups.push({ kind: "list", items: [b.text] });
    } else groups.push({ kind: "block", type: b.type, text: b.text, src: b.src, href: b.href });
  }

  return (
    <Shell user={user} active={home} compact>
      <div className="row between">
        <Link href={home}>← Ma bibliothèque</Link>
        <span className="small muted">Source : {src.label} · {src.audience}</span>
      </div>
      <div className="reader">
        <article className="card stack">
          <h1>{article.title}</h1>
          <ReadAloud text={plain} targetId="texte" />
          {cover && (
            <figure className="article-img">
              {/* Le fond reprend les couleurs de l'image (copie floutée de l'image) */}
              <div className="img-frame">
                <span className="img-bg" style={{ backgroundImage: `url("${cover.url}")` }} aria-hidden="true" />
                <ZoomImage src={cover.url} alt={`Illustration : ${article.title}`} />
              </div>
              <figcaption className="small muted">
                Image : {cover.author} · <a href={cover.pageUrl} target="_blank" rel="noreferrer">{cover.licence}</a>
              </figcaption>
            </figure>
          )}
          <div id="texte" className="text">
            {groups.map((g, i) =>
              g.kind === "list" ? (
                <ul key={i}>{g.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
              ) : g.type === "h2" ? (
                <h2 key={i}>{g.text}</h2>
              ) : g.type === "h3" ? (
                <h3 key={i}>{g.text}</h3>
              ) : g.type === "img" && g.src ? (
                <figure key={i} className="article-img in-text">
                  <div className="img-frame">
                    <span className="img-bg" style={{ backgroundImage: `url("${g.src}")` }} aria-hidden="true" />
                    <ZoomImage src={g.src} alt={g.text || `Illustration : ${article.title}`} />
                  </div>
                  <figcaption className="small muted">
                    {g.text}
                    {g.href && <> {g.text ? "· " : ""}<a href={g.href} target="_blank" rel="noreferrer">auteur et licence</a></>}
                  </figcaption>
                </figure>
              ) : (
                <p key={i}>{g.text}</p>
              ),
            )}
          </div>
          <p className="small muted" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
            Texte issu de l'article « <a href={article.url} target="_blank" rel="noreferrer">{article.title}</a> » de {src.label},
            par <a href={article.historyUrl} target="_blank" rel="noreferrer">ses contributeurs</a>, sous licence{" "}
            <a href={src.licenceUrl} target="_blank" rel="noreferrer">{src.licence}</a>. Mise en page adaptée par Memora (tableaux retirés ; l'auteur et la licence de chaque image sont sur sa page).
          </p>
        </article>
        {/* L'assistant est réservé aux élèves : les enseignants lisent sans la mascotte */}
        {user.role === "eleve" && (
          <AssistantDock>
            <TutorChat
              source={article.source}
              page={article.page}
              title={article.title}
              level={level}
              suggestions={readingSuggestions(CATALOG.find((b) => b.page === article.page)?.title ?? article.title, article.blocks.filter((b) => b.type === "h2").map((b) => b.text))}
            />
          </AssistantDock>
        )}
      </div>
    </Shell>
  );
}
