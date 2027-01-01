import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n/config";
import { fill, siteUrl } from "./url";

/** Pages offered to search engines, without the language ("" is the home page). Each exists in every language. */
export const INDEXED_PATHS = ["", "/modeles", "/tarifs", "/confidentialite"] as const;

/** The same page in each language. `x-default` is for visitors who read neither. */
export const languageUrls = (path: string): Record<string, string> => ({
  ...Object.fromEntries(LOCALES.map((l) => [l, `${siteUrl()}/${l}${path}`])),
  "x-default": `${siteUrl()}/${DEFAULT_LOCALE}${path}`,
});

/** Title, description, canonical address, other language and link preview of a public page. */
export function pageMetadata(
  locale: Locale,
  path: string,
  text: { title: string; description: string },
  vars: Record<string, string | number> = {},
): Metadata {
  const title = fill(text.title, vars);
  const description = fill(text.description, vars);
  const url = `${siteUrl()}/${locale}${path}`;
  const image = { url: `${siteUrl()}/brand/partage-${locale}.jpg`, width: 1200, height: 630 };
  return {
    title,
    description,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: {
      title,
      description,
      url,
      siteName: "Babna",
      type: "website",
      locale: locale === "ar" ? "ar_TN" : "fr_TN",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** schema.org data of the home page: the site's name and logo in search results. */
export const siteJsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl()}/#organization`,
      name: "Babna",
      alternateName: "بابنا",
      url: siteUrl(),
      logo: `${siteUrl()}/icon-512.png`,
      areaServed: "TN",
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl()}/#website`,
      name: "Babna",
      alternateName: ["بابنا", "babna.tn"],
      url: siteUrl(),
      inLanguage: LOCALES,
      publisher: { "@id": `${siteUrl()}/#organization` },
    },
  ],
});
