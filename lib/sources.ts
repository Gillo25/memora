import { parse, type HTMLElement } from "node-html-parser";

export type Source = "vikidia" | "wikipedia";

export const SOURCES: Record<Source, { label: string; api: string; base: string; licence: string; licenceUrl: string; audience: string }> = {
  vikidia: {
    label: "Vikidia",
    api: "https://fr.vikidia.org/api.php",
    base: "https://fr.vikidia.org/wiki/",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.fr",
    audience: "encyclopédie pour les 8-13 ans",
  },
  wikipedia: {
    label: "Wikipédia",
    api: "https://fr.wikipedia.org/w/api.php",
    base: "https://fr.wikipedia.org/wiki/",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
    audience: "encyclopédie générale",
  },
};

export function isSource(s: string): s is Source {
  return s === "vikidia" || s === "wikipedia";
}

const UA = "MemoraPrototype/0.1 (projet scolaire, CFP Technique Geneve)";

/** Un morceau d'article. Pour une image : text = légende, src = adresse de l'image, href = page de l'image (auteur et licence). */
export type Block = { type: "h2" | "h3" | "p" | "li" | "img"; text: string; src?: string; href?: string };

export type Article = {
  source: Source;
  title: string;
  page: string;
  url: string;
  historyUrl: string;
  blocks: Block[];
};

const STOP_SECTIONS = [
  "notes et références", "références", "voir aussi", "liens externes", "articles connexes",
  "bibliographie", "sources", "notes", "annexes", "sur les autres projets wikimedia",
  "portail", "pour aller plus loin", "lien externe", "liens internes",
];

const REMOVE = [
  "table", "style", "script", "figure", "img", "sup", "math", ".infobox", ".navbox", ".reference",
  ".references", ".mw-references-wrap", ".thumb", ".gallery", ".metadata", ".noprint", ".mw-editsection",
  ".toc", "#toc", ".homonymie", ".bandeau", ".bandeau-container", ".hatnote", ".mw-empty-elt",
  ".printfooter", ".catlinks", ".mbox", ".ambox", ".boite", ".wikitable", ".bandeau-portail",
];

function clean(text: string) {
  return text
    .replace(/\[\s*(\d+|réf\.?\s*nécessaire|modifier[^\]]*)\s*\]/gi, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

export async function api(source: Source, params: Record<string, string>) {
  const url = new URL(SOURCES[source].api);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("origin", "*");
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Api-User-Agent": UA },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`${SOURCES[source].label} a répondu ${res.status}`);
  return res.json();
}

export async function search(source: Source, q: string, limit = 8) {
  const data = await api(source, { action: "query", list: "search", srsearch: q, srlimit: String(limit), srnamespace: "0" });
  const results = (data?.query?.search ?? []) as { title: string; snippet: string }[];
  return results.map((r) => ({
    title: r.title,
    snippet: clean(r.snippet.replace(/<[^>]+>/g, "")),
  }));
}

type Pic = { src: string; href: string; caption: string };

/** Adresse complète d'une image (les wikis donnent des adresses « //… » ou « /… »). */
function absolute(url: string, base: string) {
  if (url.startsWith("//")) return "https:" + url;
  if (url.startsWith("/")) return new URL(base).origin + url;
  return url;
}

/**
 * Repère les images illustrant l'article (hors infobox, bandeaux, galeries, icônes)
 * et les remplace par un repère pour les garder à leur place dans le texte.
 */
function markPictures(root: HTMLElement, base: string): Pic[] {
  const pics: Pic[] = [];
  const figures = root.querySelectorAll("figure, div.thumb") as HTMLElement[];
  for (const fig of figures) {
    if (fig.closest(".infobox, .navbox, table, .gallery, .bandeau, .homonymie, .metadata")) continue;
    const img = fig.querySelector("img");
    if (!img) continue;
    const width = Number(img.getAttribute("width") ?? 0);
    if (width && width < 120) continue; // icônes et petits logos
    const srcset = img.getAttribute("srcset") ?? "";
    const big = srcset.split(",").map((s) => s.trim().split(" ")[0]).filter(Boolean).pop();
    const src = big || img.getAttribute("src");
    if (!src) continue;
    const link = fig.querySelector("a[href*=':']")?.getAttribute("href") ?? "";
    const caption = clean((fig.querySelector("figcaption, .thumbcaption")?.text ?? "").replace(/<[^>]+>/g, ""));
    pics.push({ src: absolute(src, base), href: link ? absolute(link, base) : "", caption });
    fig.replaceWith(parse(`<p data-memora-img="${pics.length - 1}"></p>`));
  }
  return pics;
}

const MAX_PICTURES = 8;

function extractBlocks(html: string, base: string): Block[] {
  const root = parse(html);
  const pics = markPictures(root, base);
  for (const sel of REMOVE) root.querySelectorAll(sel).forEach((el) => el.remove());
  const blocks: Block[] = [];
  const nodes = root.querySelectorAll("h2, h3, p, ul > li, ol > li");
  for (const el of nodes as HTMLElement[]) {
    // évite les doublons : un <p> dans un <li> est déjà compté avec le <li>
    if (el.tagName === "P" && el.closest("li")) continue;
    const picIndex = el.getAttribute("data-memora-img");
    if (picIndex !== undefined) {
      // Une image au plus par partie, jamais avant le premier paragraphe (l'image principale est déjà en haut).
      const pic = pics[Number(picIndex)];
      const last = blocks[blocks.length - 1];
      const sinceTitle = blocks.slice(blocks.map((b) => b.type).lastIndexOf("h2") + 1);
      const shown = blocks.filter((b) => b.type === "img").length;
      if (pic && blocks.some((b) => b.type === "p") && last?.type !== "img" && !sinceTitle.some((b) => b.type === "img") && shown < MAX_PICTURES) {
        blocks.push({ type: "img", text: pic.caption, src: pic.src, href: pic.href });
      }
      continue;
    }
    const tag = el.tagName.toLowerCase() as Block["type"];
    const text = clean(el.text);
    if (!text) continue;
    if (tag === "h2" || tag === "h3") {
      const t = text.toLowerCase();
      if (tag === "h2" && STOP_SECTIONS.some((s) => t === s || t.startsWith(s))) break;
    }
    if ((tag === "li" || tag === "p") && text.replace(/[^\p{L}\p{N}]/gu, "").length < 2) continue;
    blocks.push({ type: tag, text });
  }
  // supprime les titres et images en fin de liste
  while (blocks.length && ["h2", "h3", "img"].includes(blocks[blocks.length - 1].type)) blocks.pop();
  return blocks;
}

async function parsePage(source: Source, page: string): Promise<Article | null> {
  const data = await api(source, {
    action: "parse",
    page,
    prop: "text|displaytitle",
    redirects: "1",
    disableeditsection: "1",
    disabletoc: "1",
  });
  if (data?.error || !data?.parse) return null;
  const html: string = typeof data.parse.text === "string" ? data.parse.text : data.parse.text?.["*"] ?? "";
  const title: string = clean((data.parse.displaytitle ?? data.parse.title ?? page).replace(/<[^>]+>/g, ""));
  const realPage: string = data.parse.title ?? page;
  const blocks = extractBlocks(html, SOURCES[source].base);
  if (!blocks.some((b) => b.type !== "img")) return null;
  const slug = encodeURIComponent(realPage.replace(/ /g, "_"));
  return {
    source,
    title,
    page: realPage,
    url: SOURCES[source].base + slug,
    historyUrl: `${SOURCES[source].api.replace(/api\.php$/, "index.php")}?title=${slug}&action=history`,
    blocks,
  };
}

/** Récupère un article. Si la page n'existe pas, essaie la recherche, puis l'autre source. */
export async function getArticle(source: Source, page: string): Promise<Article | null> {
  try {
    const direct = await parsePage(source, page);
    if (direct) return direct;
    const found = await search(source, page, 1);
    if (found[0]) {
      const viaSearch = await parsePage(source, found[0].title);
      if (viaSearch) return viaSearch;
    }
  } catch (e) {
    console.error("getArticle", source, page, e);
  }
  if (source === "vikidia") {
    try {
      return await parsePage("wikipedia", page);
    } catch (e) {
      console.error("getArticle fallback", page, e);
    }
  }
  return null;
}

/** Texte brut de l'article, tronqué, pour le donner à l'IA. */
export function articleText(article: Article, maxChars = 14000) {
  let out = `Titre : ${article.title}\n\n`;
  for (const b of article.blocks) {
    if (b.type === "img") continue;
    const line = b.type === "h2" ? `\n## ${b.text}\n` : b.type === "h3" ? `\n### ${b.text}\n` : b.type === "li" ? `- ${b.text}` : b.text;
    if (out.length + line.length > maxChars) {
      out += "\n[… suite de l'article coupée …]";
      break;
    }
    out += line + "\n";
  }
  return out;
}
