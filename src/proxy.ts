import { NextResponse, type NextRequest } from "next/server";
import { isLocale, negotiateLocale } from "@/lib/i18n/config";
import { RESERVED_SLUGS } from "@/lib/slug";
import { refreshSession } from "@/lib/supabase/proxy-session";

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

  // Signed-in areas need a fresh session cookie; public pages stay cookie-free and cacheable.
  if (isLocale(first) && (rest[0] === "compte" || rest[0] === "creer" || rest[0] === "connexion"))
    return refreshSession(request, NextResponse.next());
  if (isLocale(first) || first === "i" || RESERVED_SLUGS.has(first)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/i/${first}${rest.length ? `/${rest.join("/")}` : ""}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next internals, API routes and any file with an extension (assets).
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
