import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n/config";
import { INDEXED_PATHS, languageUrls } from "@/lib/site/seo";
import { siteUrl } from "@/lib/site/url";

/** The public pages only. Customers' invitations are private: they never go in here. */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXED_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${siteUrl()}/${locale}${path}`,
      alternates: { languages: languageUrls(path) },
    })),
  );
}
