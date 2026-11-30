import { z } from "zod";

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

/** Host's own song only (we never produce or host a music library). */
export const song = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("upload"),
    assetId: z.string().min(1),
    url: z.url(),
    startAt: z.number().min(0).default(0),
    rightsConfirmed: z.literal(true),
  }),
  z.object({
    kind: z.literal("link"),
    url: z.url().refine((u) => /(youtube\.com|youtu\.be|soundcloud\.com)/.test(u), "unsupported_audio_link"),
    startAt: z.number().min(0).default(0),
    rightsConfirmed: z.literal(true),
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
  hostWhatsapp: z
    .string()
    .regex(/^\+?[0-9 ]{8,16}$/, "invalid_phone")
    .optional(),
  coverPhotoUrl: z.url().optional(),
  gallery: z.array(z.url()).max(30).default([]),
  song: song.optional(),
  gifts: optionalI18nText,
  sections,
};

export const weddingContent = z.object({
  eventType: z.literal("wedding"),
  partnerA: i18nText,
  partnerB: i18nText,
  families: optionalI18nText,
  ceremonies: z.array(ceremony).min(1).max(10),
  ...common,
});

export const engagementContent = z.object({
  eventType: z.literal("engagement"),
  partnerA: i18nText,
  partnerB: i18nText,
  families: optionalI18nText,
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

export const invitationContent = z.discriminatedUnion("eventType", [
  weddingContent,
  engagementContent,
  birthdayContent,
]);

export type InvitationContent = z.infer<typeof invitationContent>;
export type EventTypeKey = InvitationContent["eventType"];
export const EVENT_TYPES: EventTypeKey[] = ["wedding", "engagement", "birthday"];

/** Display title for an invitation, used in the page title and the WhatsApp preview. */
export function invitationTitle(c: InvitationContent, locale: "fr" | "ar"): string {
  const pick = (t: { fr?: string; ar?: string }) => t[locale] || t.fr || t.ar || "";
  if (c.eventType === "birthday") return pick(c.celebrant);
  const and = locale === "ar" ? " و" : " & ";
  return `${pick(c.partnerA)}${and}${pick(c.partnerB)}`;
}
