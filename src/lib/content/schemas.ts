import { z } from "zod";
import { OPENING_KEYS } from "@/lib/openings";
import { isSongUrl, songEmbed } from "@/lib/song";
import { isPhotoUrl, MAX_PHOTOS } from "@/lib/invitations/photos";
import { VERSE_KEYS } from "@/lib/verses";

/** Bilingual text: French, Arabic or both (F-EDT-03). At least one language is required. */
export const i18nText = z
  .object({ fr: z.string().trim().max(2000).optional(), ar: z.string().trim().max(2000).optional() })
  .refine((t) => Boolean(t.fr || t.ar), { message: "required_one_language" });

const optionalI18nText = z
  .object({ fr: z.string().trim().max(2000).optional(), ar: z.string().trim().max(2000).optional() })
  .optional();

export const CEREMONY_KINDS = [
  "henna",
  "hammam",
  "contract",
  "outia",
  "party",
  "sabeh",
  "engagement",
  "birthday",
  "conference",
  "gala",
  "custom",
] as const;

export const ceremony = z.object({
  id: z.string().min(1),
  kind: z.enum(CEREMONY_KINDS),
  title: i18nText,
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }).optional(),
  timezone: z.string().default("Africa/Tunis"),
  venueName: z.string().trim().min(1).max(200),
  address: z.string().trim().max(400).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  dressCode: optionalI18nText,
  note: optionalI18nText,
});
export type Ceremony = z.infer<typeof ceremony>;

/** A suggested song (src/lib/songs.ts) or the host's own file. Links are only read: see `songEmbed`. */
export const song = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("library"),
    /** Not checked against the list, so an invitation online survives a song we take out of it. */
    track: z.string().regex(/^[a-z0-9-]{1,40}$/),
  }),
  z.object({
    kind: z.literal("upload"),
    /** Name of the file the host picked, shown in the editor. */
    name: z.string().max(120).default(""),
    url: z.url().refine(isSongUrl, "invalid_song"),
    startAt: z.number().min(0).default(0),
    rightsConfirmed: z.literal(true),
  }),
  z.object({
    kind: z.literal("link"),
    url: z.url().refine((u) => songEmbed(u) !== null, "unsupported_audio_link"),
    startAt: z.number().min(0).default(0),
    rightsConfirmed: z.boolean().optional(),
  }),
]);

const sections = z
  .object({
    countdown: z.boolean().default(true),
    programme: z.boolean().default(true),
    map: z.boolean().default(true),
    gallery: z.boolean().default(false),
    dressCode: z.boolean().default(false),
    gifts: z.boolean().default(false),
    contact: z.boolean().default(true),
    rsvp: z.boolean().default(true),
    mabrouk: z.boolean().default(true),
    /** Gold foil over the date that guests scratch off (Signature templates). Absent = off. */
    scratchDate: z.boolean().optional(),
  })
  .default({
    countdown: true,
    programme: true,
    map: true,
    gallery: false,
    dressCode: false,
    gifts: false,
    contact: true,
    rsvp: true,
    mabrouk: true,
  });

const common = {
  languages: z
    .array(z.enum(["fr", "ar"]))
    .min(1)
    .default(["fr", "ar"]),
  message: optionalI18nText,
  /** "Bon à savoir": a short practical note (no children, parking, arrival time), from presets or typed. */
  notice: optionalI18nText,
  hostWhatsapp: z
    .string()
    .regex(/^\+?[0-9 ]{8,16}$/, "invalid_phone")
    .optional(),
  coverPhotoUrl: z.url().optional(),
  /** The host's photos (src/lib/invitations/photos.ts): the first is the couple photo, the others the gallery. */
  gallery: z.array(z.url().refine(isPhotoUrl, "invalid_photo")).max(MAX_PHOTOS).default([]),
  song: song.optional(),
  /** What to wear, for the whole event (a ceremony may also have its own `dressCode`). */
  dressCode: optionalI18nText,
  gifts: optionalI18nText,
  sections,
  /** Opening animation chosen by the host; absent = the template's default (src/lib/openings.ts). */
  opening: z.enum(OPENING_KEYS).optional(),
};

/** Quran verse at the top (Signature templates): a verse, the bismillah alone, or nothing. Absent = template default. */
export const VERSE_CHOICES = [...VERSE_KEYS, "bismillah", "none"] as const;
export type VerseChoice = (typeof VERSE_CHOICES)[number];

/** Both families, shown side by side on Signature templates (the single `families` line stays for the others). */
const familyFields = {
  families: optionalI18nText,
  familyA: optionalI18nText,
  familyB: optionalI18nText,
  verse: z.enum(VERSE_CHOICES).optional(),
};

export const weddingContent = z.object({
  eventType: z.literal("wedding"),
  partnerA: i18nText,
  partnerB: i18nText,
  ...familyFields,
  ceremonies: z.array(ceremony).min(1).max(10),
  ...common,
});

export const engagementContent = z.object({
  eventType: z.literal("engagement"),
  partnerA: i18nText,
  partnerB: i18nText,
  ...familyFields,
  ceremonies: z.array(ceremony).min(1).max(3),
  ...common,
});

export const birthdayContent = z.object({
  eventType: z.literal("birthday"),
  celebrant: i18nText,
  age: z.number().int().min(0).max(130).optional(),
  ceremonies: z.array(ceremony).min(1).max(2),
  ...common,
});

/** Logo as https URL or a small image re-encoded in the browser (PNG/WebP/JPEG data URL, max ~150 KB). */
export const logoUrl = z
  .string()
  .max(200_000)
  .refine(
    (u) => /^https:\/\//.test(u) || /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u),
    "invalid_logo",
  );

export const agendaItem = z.object({
  id: z.string().min(1),
  time: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, "invalid_time"),
  title: i18nText,
  speaker: z.string().trim().max(120).optional(),
});
export type AgendaItem = z.infer<typeof agendaItem>;

export const speaker = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  role: optionalI18nText,
});
export type Speaker = z.infer<typeof speaker>;

/** Conferences, seminars, product launches and gala dinners (pro templates C1-C5). */
export const conferenceContent = z.object({
  eventType: z.literal("conference"),
  eventName: i18nText,
  organizer: optionalI18nText,
  logoUrl: logoUrl.optional(),
  registrationUrl: z.url({ protocol: /^https?$/ }).optional(),
  ceremonies: z.array(ceremony).min(1).max(5),
  agenda: z.array(agendaItem).max(30).default([]),
  speakers: z.array(speaker).max(20).default([]),
  ...common,
});

export const invitationContent = z.discriminatedUnion("eventType", [
  weddingContent,
  engagementContent,
  birthdayContent,
  conferenceContent,
]);

export type InvitationContent = z.infer<typeof invitationContent>;
export type EventTypeKey = InvitationContent["eventType"];
/** Section switches shown in the editor, in this order. */
export const SECTION_KEYS = [
  "countdown",
  "programme",
  "map",
  "gallery",
  "dressCode",
  "gifts",
  "contact",
  "rsvp",
  "mabrouk",
  "scratchDate",
] as const;

export const EVENT_TYPES: EventTypeKey[] = ["wedding", "engagement", "birthday", "conference"];

/** Display title for an invitation, used in the page title and the WhatsApp preview. */
export function invitationTitle(c: InvitationContent, locale: "fr" | "ar"): string {
  const pick = (t: { fr?: string; ar?: string }) => t[locale] || t.fr || t.ar || "";
  if (c.eventType === "birthday") return pick(c.celebrant);
  if (c.eventType === "conference") return pick(c.eventName);
  const and = locale === "ar" ? " و" : " & ";
  return `${pick(c.partnerA)}${and}${pick(c.partnerB)}`;
}
