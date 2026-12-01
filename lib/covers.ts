import { api, SOURCES, type Source } from "./sources";
import { coverFileFor } from "./catalog";

/** Image principale d'un article, utilisée comme couverture de livre. `from` = wiki qui connaît l'image (pour les crédits). */
export type Cover = { url: string; file: string; from: Source };

type Item = { source: Source; page: string; coverFile?: string };

const key = (source: Source, page: string) => `${source}|${page}`;

/** Images principales d'une liste de pages d'un wiki (une requête pour 40 pages). */
async function pageImages(source: Source, pages: string[]): Promise<Map<string, { url: string; file: string }>> {
  const found = new Map<string, { url: string; file: string }>();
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
        if (asked && pg.thumbnail?.source && pg.pageimage) found.set(asked, { url: pg.thumbnail.source, file: pg.pageimage });
      }
    } catch (e) {
      console.error("couvertures", SOURCES[source].label, e);
    }
  }
  return found;
}

/** Vignettes de fichiers précis (Wikimedia Commons, via Wikipédia). */
async function fileThumbs(files: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!files.length) return out;
  try {
    const data = await api("wikipedia", {
      action: "query",
      prop: "imageinfo",
      iiprop: "url",
      iiurlwidth: "500",
      titles: files.map((f) => `File:${f}`).join("|"),
    });
    const back = new Map<string, string>();
    for (const f of files) back.set(`File:${f}`, f);
    for (const n of data?.query?.normalized ?? []) back.set(n.to, back.get(n.from) ?? n.from);
    for (const pg of data?.query?.pages ?? []) {
      const f = back.get(pg.title);
      const url = pg.imageinfo?.[0]?.thumburl ?? pg.imageinfo?.[0]?.url;
      if (f && url) out.set(f, url);
    }
  } catch (e) {
    console.error("couvertures (fichiers)", e);
  }
  return out;
}

/**
 * Couvertures de plusieurs livres :
 * 1. l'image choisie à la main (coverFile), sinon
 * 2. l'image principale de l'article, sinon
 * 3. pour Vikidia, l'image principale du même article sur Wikipédia.
 */
export async function getCovers(items: Item[]): Promise<Record<string, Cover>> {
  const out: Record<string, Cover> = {};

  const manual = items.filter((i) => i.coverFile);
  const thumbs = await fileThumbs(manual.map((i) => i.coverFile!));
  for (const i of manual) {
    const url = thumbs.get(i.coverFile!);
    if (url) out[key(i.source, i.page)] = { url, file: i.coverFile!, from: "wikipedia" };
  }

  const rest = items.filter((i) => !out[key(i.source, i.page)]);
  for (const source of ["vikidia", "wikipedia"] as Source[]) {
    const pages = rest.filter((i) => i.source === source).map((i) => i.page);
    if (!pages.length) continue;
    const found = await pageImages(source, pages);
    for (const [page, c] of found) out[key(source, page)] = { ...c, from: source };
  }

  const missingViki = rest.filter((i) => i.source === "vikidia" && !out[key("vikidia", i.page)]).map((i) => i.page);
  if (missingViki.length) {
    const found = await pageImages("wikipedia", missingViki);
    for (const [page, c] of found) out[key("vikidia", page)] = { ...c, from: "wikipedia" };
  }
  return out;
}

export function coverFor(covers: Record<string, Cover>, source: Source, page: string) {
  return covers[key(source, page)];
}

export type CoverCredit = { author: string; licence: string; pageUrl: string };

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** Couverture d'un article avec son auteur et sa licence, pour les crédits. */
export async function getCoverCredit(source: Source, page: string): Promise<(Cover & CoverCredit) | null> {
  const covers = await getCovers([{ source, page, coverFile: coverFileFor(page) }]);
  const cover = coverFor(covers, source, page);
  if (!cover) return null;
  const fallbackUrl = `${SOURCES[cover.from].base}File:${encodeURIComponent(cover.file)}`;
  try {
    const data = await api(cover.from, {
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
      pageUrl: info?.descriptionurl ?? fallbackUrl,
    };
  } catch {
    return { ...cover, author: "auteur inconnu", licence: "voir la page de l'image", pageUrl: fallbackUrl };
  }
}
