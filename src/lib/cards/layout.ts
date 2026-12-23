import type { InvitationContent } from "@/lib/content/schemas";
import { formatDate, type Locale } from "@/lib/i18n/config";
import type { Palette } from "@/lib/templates";

/** Printable card (F-PAY-06): A5 portrait at 300 dpi, the same file serves print (PDF) and WhatsApp (PNG). */
export const CARD_WIDTH = 1748;
export const CARD_HEIGHT = 2480;
/** A5 in PDF points (148 x 210 mm). */
export const A5_POINTS = { width: 419.53, height: 595.28 };

export type CardLanguage = "fr" | "ar" | "both";

export interface CardText {
  text: string;
  lang: Locale;
}

export interface CardCeremony {
  title: CardText[];
  when: CardText;
  venue: string;
}

export interface CardContent {
  eyebrow: CardText[];
  names: CardText[];
  families: CardText[];
  message: CardText[];
  ceremonies: CardCeremony[];
  scanHint: CardText[];
  url: string;
}

export const EYEBROW: Record<InvitationContent["eventType"], Record<Locale, string>> = {
  wedding: { fr: "Invitation au mariage", ar: "دعوة زفاف" },
  engagement: { fr: "Invitation aux fiançailles", ar: "دعوة خطوبة" },
  birthday: { fr: "Invitation à l'anniversaire", ar: "دعوة عيد ميلاد" },
  conference: { fr: "Invitation", ar: "دعوة" },
};

const SCAN: Record<Locale, string> = {
  fr: "Scannez pour ouvrir l'invitation",
  ar: "امسح الرمز لفتح الدعوة",
};

/** Languages printed on the card, in order. */
export function cardLocales(lang: CardLanguage): Locale[] {
  return lang === "both" ? ["fr", "ar"] : [lang];
}

function texts(t: { fr?: string; ar?: string } | undefined, locales: Locale[], fallback = true): CardText[] {
  if (!t) return [];
  const out = locales.flatMap((l) => (t[l] ? [{ text: t[l]!, lang: l }] : []));
  if (out.length || !fallback) return out;
  const any = (t.fr && { text: t.fr, lang: "fr" as const }) || (t.ar && { text: t.ar, lang: "ar" as const });
  return any ? [any] : [];
}

export function namesOf(c: InvitationContent, l: Locale): string {
  const pick = (t: { fr?: string; ar?: string }) => t[l] || t.fr || t.ar || "";
  if (c.eventType === "birthday") return pick(c.celebrant);
  if (c.eventType === "conference") return pick(c.eventName);
  return `${pick(c.partnerA)}${l === "ar" ? " و" : " & "}${pick(c.partnerB)}`;
}

/** Everything the card shows, already in the chosen languages, with Western digits. */
export function cardContent(c: InvitationContent, lang: CardLanguage, url: string, maxCeremonies = 3): CardContent {
  const locales = cardLocales(lang);
  const dateLocale = locales[0];
  const names = locales.map((l) => ({ text: namesOf(c, l), lang: l }));
  const uniqueNames = names.filter((n, i) => names.findIndex((m) => m.text === n.text) === i);
  return {
    eyebrow: locales.map((l) => ({ text: EYEBROW[c.eventType][l], lang: l })),
    names: uniqueNames,
    families:
      c.eventType === "birthday"
        ? []
        : c.eventType === "conference"
          ? texts(c.organizer, locales, false)
          : texts(c.families, locales, false),
    message: texts(c.message, locales, false),
    ceremonies: [...c.ceremonies]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, maxCeremonies)
      .map((cer) => ({
        title: texts(cer.title, locales),
        when: {
          lang: dateLocale,
          text: formatDate(new Date(cer.startsAt), dateLocale, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
            timeZone: cer.timezone || "Africa/Tunis",
          }),
        },
        venue: [cer.venueName, cer.address].filter(Boolean).join(" · "),
      })),
    scanHint: locales.map((l) => ({ text: SCAN[l], lang: l })),
    url: url.replace(/^https?:\/\//, ""),
  };
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/**
 * Card colours from the template palette (data-driven). The printed card always stays light and
 * easy on the eyes: light paper, the darkest palette colour for text, the accent for details.
 */
export function cardColors(p: Palette) {
  const candidates = [p.ink, p.deep, p.mid];
  const text = candidates.reduce((a, b) => (luminance(b) < luminance(a) ? b : a));
  const paper = luminance(p.light) > 0.8 ? p.light : "#FFFFFF";
  return { paper, wash: p.sky, text, soft: p.mid, accent: p.accent, line: p.mid };
}
