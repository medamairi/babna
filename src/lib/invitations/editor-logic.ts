import { invitationContent, type EventTypeKey, type InvitationContent } from "@/lib/content/schemas";
import { isLocalPhoto, uploadedPhotos } from "@/lib/invitations/photos";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { newContent } from "./draft";

export function maxCeremonies(type: EventTypeKey) {
  return { wedding: 10, engagement: 3, birthday: 2, conference: 5 }[type];
}

/** Changing the event type keeps the ceremonies, message, options and the names where they map. */
export function switchEventType(old: InvitationContent, type: EventTypeKey): InvitationContent {
  if (old.eventType === type) return old;
  const fresh = newContent(type);
  const keep = {
    languages: old.languages,
    message: old.message,
    hostWhatsapp: old.hostWhatsapp,
    song: old.song,
    sections: old.sections,
    gallery: old.gallery,
    notice: old.notice,
    dressCode: old.dressCode,
    gifts: old.gifts,
    ceremonies: old.ceremonies.slice(0, maxCeremonies(type)),
  };
  if (type === "conference") {
    const eventName = old.eventType === "conference" ? old.eventName : {};
    return { ...fresh, ...keep, eventName, sections: { ...old.sections, mabrouk: false } } as InvitationContent;
  }
  if (type === "birthday") {
    const celebrant =
      old.eventType === "birthday" ? old.celebrant : old.eventType === "conference" ? {} : old.partnerA;
    return { ...fresh, ...keep, celebrant } as InvitationContent;
  }
  const partners =
    old.eventType === "birthday"
      ? { partnerA: old.celebrant, partnerB: {} }
      : old.eventType === "conference"
        ? { partnerA: {}, partnerB: {} }
        : {
            partnerA: old.partnerA,
            partnerB: old.partnerB,
            families: old.families,
            familyA: old.familyA,
            familyB: old.familyB,
            verse: old.verse,
          };
  return { ...fresh, ...keep, ...partners } as InvitationContent;
}

export type IssueKey = keyof Dictionary["editor"]["issues"];

/** Human-sized list of what still blocks checkout, from the Zod errors. */
export function listIssues(content: InvitationContent): IssueKey[] {
  // Photos still waiting on this device are uploaded when the draft moves to the account: not an issue.
  // A song file waiting on this device neither.
  const song = content.song?.kind === "upload" && isLocalPhoto(content.song.url) ? undefined : content.song;
  const res = invitationContent.safeParse({ ...content, song, gallery: uploadedPhotos(content.gallery) });
  if (res.success) return [];
  const found = new Set<IssueKey>();
  for (const issue of res.error.issues) {
    const [head, , field] = issue.path.map(String);
    if (head === "partnerA" || head === "partnerB" || head === "celebrant") found.add("names");
    else if (head === "eventName") found.add("eventName");
    else if (head === "speakers") found.add("speakers");
    else if (head === "agenda") found.add("agenda");
    else if (head === "logoUrl") found.add("logo");
    else if (head === "registrationUrl") found.add("registration");
    else if (head === "ceremonies" && field === "venueName") found.add("venue");
    else if (head === "ceremonies" && field === "startsAt") found.add("date");
    else if (head === "song") found.add("song");
    else if (head === "hostWhatsapp") found.add("phone");
    else found.add("other");
  }
  return [...found];
}
