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

/** Demo invitations for every template: babna.tn/demo-<template-slug>. */
export function getDemoInvitation(slug: string): PublishedInvitation | undefined {
  if (!slug.startsWith("demo-")) return undefined;
  const template = getTemplate(slug.slice(5));
  // Corporate templates have no event type yet, so no demo content to show.
  if (!template || !isAvailable(template)) return undefined;
  const birthday = template.eventTypes.length === 1 && template.eventTypes[0] === "birthday";
  return {
    slug,
    templateCode: template.code,
    paletteIndex: 0,
    plan: "prestige",
    status: "live",
    version: 1,
    content: birthday ? birthdayDemo : weddingDemo,
  };
}

export const DEMO_SLUGS = LAUNCH_TEMPLATES.filter(isAvailable).map((t) => `demo-${t.slug}`);
