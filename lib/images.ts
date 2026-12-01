/**
 * Les wikis donnent des vignettes : …/thumb/a/ab/Fichier.jpg/250px-Fichier.jpg
 * - sized() demande une vignette plus grande (plus nette) ;
 * - original() donne le fichier d'origine (pour l'affichage en grand).
 */
const clean = (url: string) => url.split("?")[0];

export function sized(url: string, width = 960) {
  const u = clean(url);
  return u.replace(/\/(\d+)px-([^/]+)$/, (m, w, rest) => (Number(w) >= width ? m : `/${width}px-${rest}`));
}

export function original(url: string) {
  const u = clean(url);
  const m = u.match(/^(.*)\/thumb\/(.+)\/[^/]+$/);
  return m ? `${m[1]}/${m[2]}` : u;
}
