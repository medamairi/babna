import { NextResponse, type NextRequest } from "next/server";
import { isLocale, negotiateLocale } from "@/lib/i18n/config";
import { RESERVED_SLUGS } from "@/lib/slug";
import { refreshSession } from "@/lib/supabase/proxy-session";

/** Pages that look at who is signed in (the catalogue marks the favourites). */
const SESSION_PAGES = new Set(["compte", "admin", "creer", "connexion", "modeles"]);

/**
 * Routing:
 *   /                 -> redirect to /fr or /ar (Accept-Language)
 *   /fr/..., /ar/...  -> site pages (marketing, catalogue, customer space, admin)
 *   /<slug>           -> invitation, rewritten to the internal /i/<slug> route
 *   /<slug>/g/<code>  -> personal guest link (V2), rewritten to /i/<slug>/g/<code>
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [first, ...rest] = pathname.split("/").filter(Boolean);

  if (!first) {
    const locale = negotiateLocale(request.headers.get("accept-language"));
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  // Pages that read the session need a fresh cookie; the other public pages stay cookie-free and cacheable.
  if (isLocale(first) && SESSION_PAGES.has(rest[0])) return refreshSession(request);
  if (isLocale(first) || first === "i" || RESERVED_SLUGS.has(first)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/i/${first}${rest.length ? `/${rest.join("/")}` : ""}`;
  const response = NextResponse.rewrite(url);
  // Private page: never in a search engine. The page also says it in its own metadata.
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Skip Next internals, API routes and any file with an extension (assets).
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
