import { api, SOURCES, type Source } from "./sources";

/** Image principale d'un article (Vikidia ou Wikipédia), utilisée comme couverture de livre. */
export type Cover = { url: string; file: string };

const key = (source: Source, page: string) => `${source}|${page}`;

/** Récupère les couvertures de plusieurs livres en une seule requête par source. */
export async function getCovers(items: { source: Source; page: string }[]): Promise<Record<string, Cover>> {
  const out: Record<string, Cover> = {};
  const bySource = new Map<Source, string[]>();
  for (const it of items) bySource.set(it.source, [...(bySource.get(it.source) ?? []), it.page]);

  await Promise.all(
    [...bySource].map(async ([source, pages]) => {
      for (let i = 0; i < pages.length; i += 40) {
        const chunk = pages.slice(i, i + 40);
        try {
          const data = await api(source, {
            action: "query",
            prop: "pageimages",
            piprop: "thumbnail|name",
            pithumbsize: "500",
            redirects: "1",
            titles: chunk.join("|"),
          });
          // Retrouve le titre demandé à partir du titre final (après normalisation et redirections).
          const back = new Map<string, string>();
          for (const p of chunk) back.set(p, p);
          for (const n of data?.query?.normalized ?? []) back.set(n.to, back.get(n.from) ?? n.from);
          for (const r of data?.query?.redirects ?? []) back.set(r.to, back.get(r.from) ?? r.from);
          for (const pg of data?.query?.pages ?? []) {
            const asked = back.get(pg.title);
            if (asked && pg.thumbnail?.source && pg.pageimage) {
              out[key(source, asked)] = { url: pg.thumbnail.source, file: pg.pageimage };
            }
          }
        } catch (e) {
          console.error("couvertures", SOURCES[source].label, e);
        }
      }
    }),
  );
  return out;
}

export function coverFor(covers: Record<string, Cover>, source: Source, page: string) {
  return covers[key(source, page)];
}

export type CoverCredit = { file: string; author: string; licence: string; pageUrl: string };

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** Auteur et licence de l'image de couverture, pour les crédits. */
export async function getCoverCredit(source: Source, page: string): Promise<(Cover & CoverCredit) | null> {
  const covers = await getCovers([{ source, page }]);
  const cover = coverFor(covers, source, page);
  if (!cover) return null;
  try {
    const data = await api(source, {
      action: "query",
      prop: "imageinfo",
      iiprop: "extmetadata|url",
      titles: `File:${cover.file}`,
    });
    const info = data?.query?.pages?.[0]?.imageinfo?.[0];
    const meta = info?.extmetadata ?? {};
    return {
      ...cover,
      author: stripHtml(meta.Artist?.value ?? "") || "auteur inconnu",
      licence: stripHtml(meta.LicenseShortName?.value ?? "") || "voir la page de l'image",
      pageUrl: info?.descriptionurl ?? `${SOURCES[source].base}File:${encodeURIComponent(cover.file)}`,
    };
  } catch {
    return { ...cover, author: "auteur inconnu", licence: "voir la page de l'image", pageUrl: `${SOURCES[source].base}File:${encodeURIComponent(cover.file)}` };
  }
}
