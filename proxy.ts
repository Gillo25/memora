import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, COOKIE_OPTIONS, makeToken, readToken } from "@/lib/session";

/**
 * Session glissante de 30 minutes :
 * - à chaque page visitée, le compteur repart à 30 minutes ;
 * - après 30 minutes sans activité, l'utilisateur est déconnecté et renvoyé vers la connexion.
 */
export function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.next();

  const user = readToken(token);
  const path = request.nextUrl.pathname;

  if (!user) {
    // Session expirée : on la supprime. Sur une page privée, on explique pourquoi.
    const isPublic = path === "/" || path.startsWith("/connexion");
    const res = isPublic || path.startsWith("/api")
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/connexion?expire=1", request.url));
    res.cookies.delete(COOKIE_NAME);
    return res;
  }

  const res = NextResponse.next();
  res.cookies.set(COOKIE_NAME, makeToken(user.id), COOKIE_OPTIONS);
  return res;
}

export const config = {
  matcher: ["/((?!_next/|favicon|icon|apple-icon|manifest|logo|.*\\.(?:png|webp|svg|ico)$).*)"],
};
