/**
 * How the catalogue presents the templates (Dec 16 2026, Mohamed: "the organisation of the templates on the site
 * and the thumbnails are the way we attract and keep people"). Collections group templates by look, the
 * favourites row opens the page, and every card shows pictures taken from the live demo (scripts/thumbs/gallery.mjs).
 */
import type { Locale } from "@/lib/i18n/config";
import { illustrationUrl } from "./index";
import type { TemplateDefinition } from "./types";

export type CollectionKey = "photo" | "portes" | "tunisie" | "fleurs" | "palais" | "fetes" | "pro";

/** Collections in page order: the photographic flat-lays first (closest to real stationery), professional last. */
export const COLLECTIONS: { key: CollectionKey; fr: string; ar: string; frLead: string; arLead: string }[] = [
  {
    key: "photo",
    fr: "Papeterie photo",
    ar: "بطاقات بالصور الحقيقية",
    frLead: "De vraies photos : velours, marbre, porcelaine, fleurs fraîches. Comme un faire-part posé sur la table.",
    arLead: "صور حقيقية: مخمل ورخام وخزف وورود طبيعية، كأنّ بطاقة الدعوة موضوعة أمامك على الطاولة.",
  },
  {
    key: "portes",
    fr: "Portes & surprises",
    ar: "أبواب ومفاجآت",
    frLead: "Une porte de roses, un portail fleuri, des bougies à souffler, une bouteille à la mer : l'ouverture devient un moment.",
    arLead: "باب من الورود، بوابة حديقة، شموع تُطفأ، قارورة على الشاطئ: لحظة الفتح تصبح ذكرى.",
  },
  {
    key: "tunisie",
    fr: "Lieux de Tunisie",
    ar: "أماكن من تونس",
    frLead: "Sidi Bou Saïd, Djerba, le Sahara, une dar de la médina : la porte s'ouvre sur chez nous.",
    arLead: "سيدي بوسعيد، جربة، الصحراء ودار في المدينة العتيقة: الباب يُفتح على بلادنا.",
  },
  {
    key: "palais",
    fr: "Palais & traditions",
    ar: "قصور وتقاليد",
    frLead: "Une grande porte de palais, une nuit du henné : pour les soirées qu'on attend toute l'année.",
    arLead: "باب قصر كبير وليلة حنّة: للسهرات التي ننتظرها طوال العام.",
  },
  {
    key: "fleurs",
    fr: "Jardins & fleurs",
    ar: "حدائق وورود",
    frLead: "Roses, jasmin, fleur d'oranger : une carte scellée à la cire qui s'ouvre en douceur.",
    arLead: "ورد وياسمين وزهر: بطاقة مختومة بالشمع تُفتح بهدوء.",
  },
  {
    key: "fetes",
    fr: "Anniversaires & fêtes",
    ar: "أعياد ميلاد وحفلات",
    frLead: "Des ballons, des bougies à souffler : pour les anniversaires des petits et des grands.",
    arLead: "بالونات وشموع تُطفأ: لأعياد ميلاد الصغار والكبار.",
  },
  {
    key: "pro",
    fr: "Conférences & gala",
    ar: "مؤتمرات وحفلات رسمية",
    frLead: "Badge, programme, intervenants et inscription : pour les événements d'entreprise.",
    arLead: "شارة وبرنامج ومتدخّلون وتسجيل: لفعاليات الشركات.",
  },
];

const COLLECTION_OF: Record<string, CollectionKey> = {
  SG25: "photo",
  SG26: "photo",
  SG27: "photo",
  SG28: "photo",
  SG29: "photo",
  SG30: "photo",
  SG31: "photo",
  SG14: "tunisie",
  SG15: "tunisie",
  SG16: "tunisie",
  SG17: "tunisie",
  SG13: "palais",
  SG22: "palais",
  SG20: "palais",
  SG1: "fleurs",
  SG2: "fleurs",
  SG3: "fleurs",
  SG4: "fleurs",
  SG5: "fleurs",
  SG10: "fleurs",
  SG11: "fleurs",
  SG12: "fleurs",
  SG8: "pro",
  SG9: "pro",
  SG32: "portes",
  SG33: "portes",
  SG34: "portes",
  SG35: "fetes",
  SG36: "fetes",
  SG37: "portes",
  SG38: "photo",
  SG39: "photo",
  SG40: "photo",
  SG41: "photo",
  SG42: "photo",
};

/** "Nos coups de cœur": the strongest templates, the newest first (Mohamed, Dec 23: Brocart d'or and Velours lead). */
export const FEATURED_CODES = ["SG38", "SG25", "SG42", "SG39", "SG41", "SG40", "SG32", "SG14", "SG13", "SG27", "SG28", "SG17", "SG26", "SG1"];

/** Place of a template in the favourites; templates outside them share the last place. */
export function featuredRank(code: string): number {
  const i = FEATURED_CODES.indexOf(code);
  return i === -1 ? FEATURED_CODES.length : i;
}

/** The home page carousel: the favourites, mixed so that every kind of event and opening shows. */
export const CAROUSEL_CODES = ["SG38", "SG25", "SG42", "SG39", "SG14", "SG32", "SG41", "SG36", "SG13", "SG27"];

/**
 * Openings shown on the home page, each with the template that plays it. Only openings a host can really get: the
 * older drawn ones (src/lib/openings.ts) belong to retired templates. Pictures: scripts/thumbs/openings.mjs.
 */
export const OPENING_TILES = [
  { key: "door", code: "SG14" },
  { key: "envelope", code: "SG25" },
  { key: "scratch", code: "SG42" },
  { key: "veil", code: "SG4" },
  { key: "balloons", code: "SG35" },
  { key: "jasmine", code: "SG5" },
  { key: "candles", code: "SG36" },
  { key: "bottle", code: "SG37" },
  { key: "ring", code: "SG22" },
] as const;

/** Templates added recently, marked "Nouveau". */
const NEW_CODES = new Set(["SG22", "SG25", "SG26", "SG27", "SG28", "SG29", "SG30", "SG31", "SG32", "SG33", "SG34", "SG35", "SG36", "SG37", "SG38", "SG39", "SG40", "SG41", "SG42"]);

export function collectionOf(t: TemplateDefinition): CollectionKey {
  if (COLLECTION_OF[t.code]) return COLLECTION_OF[t.code];
  if (t.eventTypes.includes("conference")) return "pro";
  return occasionOf(t) === "fetes" ? "fetes" : "fleurs";
}

export type Occasion = "mariage" | "fetes" | "pro";

/** Event types shown under "Fêtes & anniversaires" (Dec 18 2026, Mohamed: birthdays get their own section). */
const FETE_EVENTS = new Set(["birthday", "party", "baby"]);

/** The occasion filter a template sits under in the catalogue. */
export function occasionOf(t: TemplateDefinition): Occasion {
  if (t.eventTypes.includes("conference")) return "pro";
  if (t.eventTypes.length && t.eventTypes.every((e) => FETE_EVENTS.has(e))) return "fetes";
  return "mariage";
}

export function isNew(t: TemplateDefinition): boolean {
  return NEW_CODES.has(t.code);
}

/** What the guest taps to open the invitation, named on the card. */
const OPENING_LABEL: Record<string, { fr: string; ar: string }> = {
  gatefold: { fr: "Carte à ruban", ar: "بطاقة بشريط" },
  envelope: { fr: "Enveloppe scellée", ar: "ظرف مختوم" },
  door: { fr: "Porte", ar: "باب" },
  portal: { fr: "Porte", ar: "باب" },
  palace: { fr: "Porte de palais", ar: "باب قصر" },
  badge: { fr: "Badge", ar: "شارة" },
  slide: { fr: "Portes coulissantes", ar: "أبواب منزلقة" },
  curtain: { fr: "Rideau", ar: "ستارة" },
  veil: { fr: "Voile", ar: "وشاح" },
  bloom: { fr: "Fleur qui s'ouvre", ar: "زهرة تتفتّح" },
  velvet: { fr: "Enveloppe de velours", ar: "ظرف مخملي" },
  brocade: { fr: "Enveloppe brodée", ar: "ظرف مطرّز" },
  painted: { fr: "Enveloppe peinte", ar: "ظرف مرسوم" },
  frame: { fr: "Cadre doré", ar: "إطار ذهبي" },
  vellum: { fr: "Papier calque", ar: "ورق شفاف" },
  candles: { fr: "Bougies à souffler", ar: "شموع تُطفأ" },
  bottle: { fr: "Bouteille à la mer", ar: "قارورة على الشاطئ" },
};

export function openingLabel(t: TemplateDefinition, locale: Locale): string | undefined {
  if (!t.signature) return undefined;
  const gate = t.signature.gate ?? "gatefold";
  return OPENING_LABEL[gate]?.[locale];
}

const paletteNo = (t: TemplateDefinition, i: number) => Math.min(Math.max(i, 0), t.palettes.length - 1) + 1;

/**
 * Catalogue pictures (3:4, 600x800) taken from the live demo by scripts/thumbs/gallery.mjs: the closed opening
 * ("cover") and the opened invitation centred on the names ("inside", in the visitor's language).
 */
export function thumbUrl(
  t: TemplateDefinition,
  paletteIndex: number,
  kind: "cover" | "inside" = "cover",
  locale: Locale = "fr",
): string {
  const n = paletteNo(t, paletteIndex);
  return kind === "cover" ? `/thumbs/${t.code}/cover-${n}.webp` : `/thumbs/${t.code}/inside-${locale}-${n}.webp`;
}

/**
 * The two pictures of a gallery card: "front" shown first, "back" on hover. Usually the closed opening then the
 * opened invitation; the other way round when the closed state says little (vellum flat-lays whose names show
 * faintly through the calque, templates with no opening that start on the verse).
 */
export function cardPictures(t: TemplateDefinition, paletteIndex: number, locale: Locale): { front: string; back: string } {
  const cover = thumbUrl(t, paletteIndex, "cover");
  const inside = thumbUrl(t, paletteIndex, "inside", locale);
  const gate = t.signature?.gate;
  // Brocart d'or: Mohamed (Dec 19) chose the arch over the lake as its card, the envelope comes on hover
  const insideFirst = gate === "vellum" || gate === "none" || gate === "brocade";
  return insideFirst ? { front: inside, back: cover } : { front: cover, back: inside };
}

/** The free paper card of a template with sample names. Pictures: scripts/thumbs/cards.mjs. */
export const paperCardUrl = (code: string) => `/thumbs/cards/${code}.webp`;

/** Paper cards fanned out on the home page, the middle one in front. */
export const PAPER_CARD_CODES = ["SG39", "SG38", "SG42"] as const;

/** Card picture for any template: the gallery cover when it has one (Signature), else its old illustration. */
export function cardImage(t: TemplateDefinition, locale: Locale = "fr", paletteIndex = 0): string {
  return t.code.startsWith("SG") ? cardPictures(t, paletteIndex, locale).front : illustrationUrl(t, paletteIndex);
}
