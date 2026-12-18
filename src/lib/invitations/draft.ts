import type { Ceremony, EventTypeKey, InvitationContent } from "@/lib/content/schemas";
import { DEFAULT_TEMPLATE_CODE, getTemplate, isAvailable, SIGNATURE_TEMPLATES, TEMPLATES } from "@/lib/templates";
import type { TemplateDefinition } from "@/lib/templates";

export interface EditorDraft {
  templateCode: string;
  paletteIndex: number;
  content: InvitationContent;
  updatedAt: string;
}

const DEFAULT_SECTIONS: InvitationContent["sections"] = {
  countdown: true,
  programme: true,
  map: true,
  gallery: false,
  dressCode: false,
  gifts: false,
  contact: true,
  rsvp: true,
  mabrouk: true,
};

let counter = 0;
export const newId = () => `c${Date.now().toString(36)}${(counter++).toString(36)}`;

export function newCeremony(kind: Ceremony["kind"], startsAt = defaultStart()): Ceremony {
  const titles: Record<Ceremony["kind"], { fr: string; ar: string }> = {
    henna: { fr: "Soirée du henné", ar: "ليلة الحنّة" },
    hammam: { fr: "Hammam", ar: "الحمّام" },
    contract: { fr: "Signature du contrat", ar: "كتب الكتاب" },
    outia: { fr: "Outia", ar: "الوطية" },
    party: { fr: "Fête de mariage", ar: "حفل الزفاف" },
    sabeh: { fr: "Sbah", ar: "الصباح" },
    engagement: { fr: "Fiançailles", ar: "الخطوبة" },
    birthday: { fr: "Fête d'anniversaire", ar: "حفلة عيد الميلاد" },
    conference: { fr: "Conférence", ar: "المؤتمر" },
    gala: { fr: "Dîner de gala", ar: "عشاء الحفل" },
    custom: { fr: "Événement", ar: "مناسبة" },
  };
  return { id: newId(), kind, title: titles[kind], startsAt, timezone: "Africa/Tunis", venueName: "" };
}

function defaultStart(time = "20:00"): string {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + 3, 1);
  return localInputToIso(`${d.toISOString().slice(0, 10)}T${time}`, "Africa/Tunis");
}

/**
 * True while a ceremony still has the placeholder date newCeremony() gives it (the 1st of a month at 20:00 or 09:00),
 * so the editor can ask the host to pick the real one (visitor test, Dec 17: "1 March 2027" looked chosen).
 */
export function isDefaultStart(iso: string, timeZone: string): boolean {
  return /-01T(20|09):00$/.test(isoToLocalInput(iso, timeZone));
}

/** A fresh, empty invitation for an event type. */
export function newContent(eventType: EventTypeKey): InvitationContent {
  const common = { languages: ["fr", "ar"] as ("fr" | "ar")[], gallery: [], sections: { ...DEFAULT_SECTIONS } };
  if (eventType === "conference")
    return {
      eventType,
      eventName: {},
      ceremonies: [newCeremony("conference", defaultStart("09:00"))],
      agenda: [],
      speakers: [],
      ...common,
      sections: { ...DEFAULT_SECTIONS, mabrouk: false, countdown: false },
    } as InvitationContent;
  if (eventType === "birthday")
    return { eventType, celebrant: {}, ceremonies: [newCeremony("birthday")], ...common } as InvitationContent;
  if (eventType === "engagement")
    return {
      eventType,
      partnerA: {},
      partnerB: {},
      ceremonies: [newCeremony("engagement")],
      ...common,
    } as InvitationContent;
  return { eventType, partnerA: {}, partnerB: {}, ceremonies: [newCeremony("party")], ...common } as InvitationContent;
}

export function newDraft(templateCode: string, eventType?: EventTypeKey): EditorDraft {
  const chosen = getTemplate(templateCode);
  // A retired template gives way to a current one for the same event; unknown codes to the default template.
  // When no current template covers that event (birthdays are hidden for now), a Signature one still serves it.
  const sameEvent = (t: TemplateDefinition) => isAvailable(t) && t.eventTypes[0] === chosen?.eventTypes[0];
  const current = chosen?.retired ? (TEMPLATES.find(sameEvent) ?? SIGNATURE_TEMPLATES.find(sameEvent)) : undefined;
  const template =
    chosen && isAvailable(chosen) && !chosen.retired ? chosen : current || getTemplate(DEFAULT_TEMPLATE_CODE);
  const type =
    eventType && template?.eventTypes.includes(eventType) ? eventType : (template?.eventTypes[0] ?? "wedding");
  return {
    templateCode: template?.code ?? DEFAULT_TEMPLATE_CODE,
    paletteIndex: 0,
    content: newContent(type),
    updatedAt: new Date().toISOString(),
  };
}

/** Offset in minutes of a time zone at a given instant (Africa/Tunis is +60 all year). */
function tzOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - date.getTime()) / 60000);
}

const pad = (n: number) => String(Math.abs(n)).padStart(2, "0");

/** "2027-07-10T21:00" typed in Tunis -> "2027-07-10T21:00:00+01:00". */
export function localInputToIso(value: string, timeZone: string): string {
  const [date, time = "00:00"] = value.split("T");
  const naive = new Date(`${date}T${time.slice(0, 5)}:00Z`);
  let offset = tzOffsetMinutes(naive, timeZone);
  offset = tzOffsetMinutes(new Date(naive.getTime() - offset * 60000), timeZone);
  const sign = offset >= 0 ? "+" : "-";
  return `${date}T${time.slice(0, 5)}:00${sign}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)}`;
}

/** ISO instant -> "2027-07-10T21:00" as shown in the ceremony's time zone (for <input type="datetime-local">). */
export function isoToLocalInput(iso: string, timeZone: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const shifted = new Date(d.getTime() + tzOffsetMinutes(d, timeZone) * 60000);
  return shifted.toISOString().slice(0, 16);
}

export const LOCAL_DRAFT_KEY = "babna:draft";
export const LOCAL_FAVOURITES_KEY = "babna:favourites";
