import type { InvitationContent } from "@/lib/content/schemas";
import { getTemplate, isAvailable, LAUNCH_TEMPLATES } from "@/lib/templates";

export interface PublishedInvitation {
  slug: string;
  templateCode: string;
  paletteIndex: number;
  plan: "essentiel" | "premium" | "prestige";
  status: "draft" | "live";
  version: number;
  content: InvitationContent;
}

const weddingDemo: InvitationContent = {
  eventType: "wedding",
  partnerA: { fr: "Amira", ar: "أميرة" },
  partnerB: { fr: "Youssef", ar: "يوسف" },
  families: { fr: "Les familles Ben Salah et Trabelsi", ar: "عائلتا بن صالح والطرابلسي" },
  message: {
    fr: "ont la joie de vous convier à célébrer leur union.",
    ar: "يتشرفان بدعوتكم لمشاركتهما فرحة زفافهما.",
  },
  hostWhatsapp: "+216 20 000 000",
  languages: ["fr", "ar"],
  gallery: [],
  ceremonies: [
    {
      id: "henna",
      kind: "henna",
      title: { fr: "Soirée du henné", ar: "ليلة الحنّة" },
      startsAt: "2027-07-08T20:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
    {
      id: "party",
      kind: "party",
      title: { fr: "Fête de mariage", ar: "حفل الزفاف" },
      startsAt: "2027-07-10T21:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Salle Les Jasmins",
      address: "La Marsa",
      lat: 36.8782,
      lng: 10.3247,
    },
  ],
  sections: {
    countdown: true,
    programme: true,
    map: true,
    gallery: false,
    dressCode: false,
    gifts: false,
    contact: true,
    rsvp: true,
    mabrouk: true,
  },
};

/** Signature templates show a full wedding day: both families, a verse, the day's programme and a dress code. */
const signatureDemo: InvitationContent = {
  eventType: "wedding",
  partnerA: { fr: "Amira", ar: "أميرة" },
  partnerB: { fr: "Youssef", ar: "يوسف" },
  familyA: { fr: "Ben Salah", ar: "بن صالح" },
  familyB: { fr: "Trabelsi", ar: "الطرابلسي" },
  message: {
    fr: "ont la joie de vous convier au mariage de leurs enfants",
    ar: "يتشرّفون بدعوتكم لمشاركتهم فرحة زفاف ابنيهما",
  },
  hostWhatsapp: "+216 20 000 000",
  languages: ["ar", "fr"],
  gallery: [],
  ceremonies: [
    {
      id: "contract",
      kind: "contract",
      title: { fr: "Contrat de mariage", ar: "عقد القران" },
      startsAt: "2027-07-10T16:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
    {
      id: "welcome",
      kind: "custom",
      title: { fr: "Accueil des invités", ar: "استقبال الضيوف" },
      startsAt: "2027-07-10T18:30:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
    {
      id: "party",
      kind: "party",
      title: { fr: "Dîner & soirée", ar: "العشاء والسهرة" },
      startsAt: "2027-07-10T21:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
      dressCode: {
        fr: "Nous serions ravis que vous portiez les teintes de la fête : ivoire, or doux et vert sauge.",
        ar: "يسعدنا أن تشاركونا ألوان الحفل: درجات العاجي والذهبي الهادئ والأخضر الفاتح.",
      },
    },
  ],
  sections: {
    countdown: true,
    programme: true,
    map: true,
    gallery: false,
    dressCode: false,
    gifts: false,
    contact: true,
    rsvp: true,
    mabrouk: true,
  },
};

/** Nuit du henné (SG20): one evening of the wedding week, the bride's henna, with the families. */
const henneDemo: InvitationContent = {
  ...signatureDemo,
  message: {
    fr: "ont le plaisir de vous inviter à la soirée du henné de leur fille",
    ar: "يتشرّفون بدعوتكم لسهرة حنّة ابنتهم",
  },
  ceremonies: [
    {
      id: "henna",
      kind: "henna",
      title: { fr: "Soirée du henné", ar: "سهرة الحنّة" },
      startsAt: "2027-07-08T20:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
  ],
};

/** Hammam de la mariée (SG23): the bride's hammam, one afternoon of the wedding week, for the women of both families. */
const hammamDemo: InvitationContent = {
  ...signatureDemo,
  message: {
    fr: "ont le plaisir de vous inviter au hammam de leur fille",
    ar: "يتشرّفون بدعوتكم لحمّام ابنتهم العروسة",
  },
  ceremonies: [
    {
      id: "hammam",
      kind: "hammam",
      title: { fr: "Hammam de la mariée", ar: "حمّام العروسة" },
      startsAt: "2027-07-07T15:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Hammam Sidi Bou Saïd",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
  ],
};

/** L'écrin (SG22): the khotba, the families announce the engagement and the ring. */
const khotbaDemo: InvitationContent = {
  ...signatureDemo,
  message: {
    fr: "ont la joie de vous inviter à la fête des fiançailles de leurs enfants",
    ar: "يتشرّفون بدعوتكم لحفل خطوبة ابنيهما",
  },
  ceremonies: [
    {
      id: "engagement",
      kind: "engagement",
      title: { fr: "Fête des fiançailles", ar: "حفل الخطوبة" },
      startsAt: "2027-04-17T19:30:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Dar Zarrouk",
      address: "Sidi Bou Saïd",
      lat: 36.8703,
      lng: 10.3474,
    },
  ],
};

const birthdayDemo: InvitationContent = {
  eventType: "birthday",
  celebrant: { fr: "Lina", ar: "لينا" },
  age: 7,
  message: { fr: "fête ses 7 ans et t'invite !", ar: "تحتفل بعيد ميلادها السابع وتدعوك!" },
  hostWhatsapp: "+216 20 000 000",
  languages: ["fr", "ar"],
  gallery: [],
  ceremonies: [
    {
      id: "party",
      kind: "birthday",
      title: { fr: "Goûter d'anniversaire", ar: "حفلة عيد الميلاد" },
      startsAt: "2027-05-15T16:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Jardin du Belvédère",
      address: "Tunis",
    },
  ],
  sections: {
    countdown: true,
    programme: true,
    map: true,
    gallery: false,
    dressCode: false,
    gifts: false,
    contact: true,
    rsvp: true,
    mabrouk: true,
  },
};

const conferenceDemo: InvitationContent = {
  eventType: "conference",
  eventName: { fr: "Forum Tunisie Digitale 2027", ar: "منتدى تونس الرقمية 2027" },
  organizer: { fr: "Médina Tech", ar: "ميدينا تك" },
  message: {
    fr: "Une journée pour imaginer les services numériques de demain, avec les acteurs tunisiens du secteur.",
    ar: "يوم لتصوّر الخدمات الرقمية للغد مع الفاعلين التونسيين في القطاع.",
  },
  registrationUrl: "https://example.com/inscription",
  languages: ["fr", "ar"],
  gallery: [],
  ceremonies: [
    {
      id: "forum",
      kind: "conference",
      title: { fr: "Forum", ar: "المنتدى" },
      startsAt: "2027-10-14T09:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Palais des Congrès",
      address: "Tunis",
    },
  ],
  agenda: [
    { id: "a1", time: "09:00", title: { fr: "Accueil et café", ar: "الاستقبال والقهوة" } },
    { id: "a2", time: "10:00", title: { fr: "Keynote d'ouverture", ar: "الكلمة الافتتاحية" }, speaker: "Amira Gharbi" },
    {
      id: "a3",
      time: "11:30",
      title: { fr: "Table ronde : la fintech en Tunisie", ar: "مائدة مستديرة: التكنولوجيا المالية في تونس" },
    },
    { id: "a4", time: "14:00", title: { fr: "Ateliers", ar: "ورشات العمل" } },
  ],
  speakers: [
    {
      id: "s1",
      name: "Amira Gharbi",
      role: { fr: "Directrice générale, Médina Tech", ar: "المديرة العامة، ميدينا تك" },
    },
    { id: "s2", name: "Karim Ben Salah", role: { fr: "Fondateur, PayLab", ar: "مؤسس، باي لاب" } },
  ],
  sections: {
    countdown: false,
    programme: true,
    map: true,
    gallery: false,
    dressCode: false,
    gifts: false,
    contact: true,
    rsvp: true,
    mabrouk: false,
  },
};

const galaDemo: InvitationContent = {
  ...conferenceDemo,
  eventName: { fr: "Les 20 ans de Médina Tech", ar: "عشرون سنة ميدينا تك" },
  message: {
    fr: "Nous avons le plaisir de vous convier à notre dîner de gala.",
    ar: "يسعدنا دعوتكم إلى عشاء الحفل الرسمي.",
  },
  registrationUrl: undefined,
  ceremonies: [
    {
      id: "gala",
      kind: "gala",
      title: { fr: "Dîner de gala", ar: "عشاء الحفل" },
      startsAt: "2027-12-11T20:00:00+01:00",
      timezone: "Africa/Tunis",
      venueName: "Hôtel Le Belvédère",
      address: "Tunis",
    },
  ],
  agenda: [],
  speakers: [],
};

/** Demo invitations for every template: babna.tn/demo-<template-slug>. */
export function getDemoInvitation(slug: string): PublishedInvitation | undefined {
  if (!slug.startsWith("demo-")) return undefined;
  const template = getTemplate(slug.slice(5));
  // Corporate templates have no event type yet, so no demo content to show.
  if (!template || !isAvailable(template)) return undefined;
  const first = template.eventTypes[0];
  const content =
    first === "conference"
      ? template.event === "gala"
        ? galaDemo
        : conferenceDemo
      : first === "birthday"
        ? birthdayDemo
        : template.event === "henna"
          ? henneDemo
          : template.code === "SG23"
            ? hammamDemo
            : template.code === "SG22"
              ? khotbaDemo
              : template.layout === "signature"
                ? signatureDemo
                : weddingDemo;
  // The ritual templates (Dec 10 2026) also show the date to scratch and a "good to know" note.
  const ritual = ["SG18", "SG19", "SG20", "SG21", "SG22", "SG23", "SG24"].includes(template.code);
  return {
    slug,
    templateCode: template.code,
    paletteIndex: 0,
    plan: "prestige",
    status: "live",
    version: 1,
    content: ritual
      ? {
          ...content,
          notice: {
            fr: "Pour que chacun profite pleinement de la soirée, nous vous remercions de venir sans enfants.",
            ar: "باش الكل يتهنّى بالسهرة، نطلبو منكم ما تجيبوش الصغار. ربي يخلّيهوملكم.",
          },
          sections: { ...content.sections, scratchDate: true },
        }
      : content,
  };
}

export const DEMO_SLUGS = LAUNCH_TEMPLATES.filter(isAvailable).map((t) => `demo-${t.slug}`);
