export const LOCALES = ["fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

export const dirFor = (locale: Locale): "rtl" | "ltr" => (locale === "ar" ? "rtl" : "ltr");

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
