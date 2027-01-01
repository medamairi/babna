import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site/url";

/**
 * Everything may be read, on purpose: invitations, the account and staging answer `noindex`, and a
 * search engine only sees that answer on a page it is allowed to open. Blocking them here could
 * leave their bare address in Google.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteUrl()}/sitemap.xml` };
}
