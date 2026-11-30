import { invitationContent, type EventTypeKey, type InvitationContent } from "@/lib/content/schemas";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { newContent } from "./draft";

export function maxCeremonies(type: EventTypeKey) {
  return type === "wedding" ? 10 : type === "engagement" ? 3 : 2;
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
    ceremonies: old.ceremonies.slice(0, maxCeremonies(type)),
  };
  if (type === "birthday") {
    const celebrant = old.eventType === "birthday" ? old.celebrant : old.partnerA;
    return { ...fresh, ...keep, celebrant } as InvitationContent;
  }
  const partners =
    old.eventType === "birthday"
      ? { partnerA: old.celebrant, partnerB: {} }
      : { partnerA: old.partnerA, partnerB: old.partnerB, families: old.families };
  return { ...fresh, ...keep, ...partners } as InvitationContent;
}

export type IssueKey = keyof Dictionary["editor"]["issues"];

/** Human-sized list of what still blocks checkout, from the Zod errors. */
export function listIssues(content: InvitationContent): IssueKey[] {
  const res = invitationContent.safeParse(content);
  if (res.success) return [];
  const found = new Set<IssueKey>();
  for (const issue of res.error.issues) {
    const [head, , field] = issue.path.map(String);
    if (head === "partnerA" || head === "partnerB" || head === "celebrant") found.add("names");
    else if (head === "ceremonies" && field === "venueName") found.add("venue");
    else if (head === "ceremonies" && field === "startsAt") found.add("date");
    else if (head === "song") found.add("song");
    else if (head === "hostWhatsapp") found.add("phone");
    else found.add("other");
  }
  return [...found];
}
