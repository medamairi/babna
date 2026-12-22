export const LOCALES = ["fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

export const dirFor = (locale: Locale): "rtl" | "ltr" => (locale === "ar" ? "rtl" : "ltr");

/**
 * BCP 47 tag for Intl formatting. Western digits (0123456789) everywhere, Arabic included:
 * Mohamed's rule (30 Nov 2026), and the usual practice in Tunisia. Always format dates,
 * times, prices and counters through this tag (or the helpers below), never "ar" alone.
 */
export const intlLocale = (locale: Locale): string => (locale === "ar" ? "ar-TN-u-nu-latn" : "fr-TN-u-nu-latn");

export const formatNumber = (n: number, locale: Locale, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(intlLocale(locale), { ...options, numberingSystem: "latn" }).format(n);

export const formatDate = (d: Date, locale: Locale, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(intlLocale(locale), { ...options, numberingSystem: "latn" }).format(d);

/** The site's own dates (orders, messages) are told in Tunisian time, on the server as on the phone. */
export const SITE_TIME_ZONE = "Africa/Tunis";

/** Bilingual text stored as JSON in the database: { fr, ar }. */
export type I18nText = Partial<Record<Locale, string>>;

/** Pick the text in the wanted language, falling back to the other one (F-EDT-03). */
export function pickText(text: I18nText | undefined, locale: Locale): string {
  if (!text) return "";
  return text[locale] || text[locale === "fr" ? "ar" : "fr"] || "";
}

/** Choose the locale from an Accept-Language header. Arabic first if preferred, else French. */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const langs = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of langs) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}
