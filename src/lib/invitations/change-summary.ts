import type { Ceremony, InvitationContent } from "@/lib/content/schemas";

export type ChangedField = "date" | "time" | "venue";
export interface CeremonyChange {
  ceremonyId: string;
  fields: ChangedField[];
}

/**
 * Compare two published versions and list what guests must notice (F-LIV-03):
 * a changed day, a changed time, or a changed venue, per ceremony.
 */
export function changeSummary(prev: InvitationContent, next: InvitationContent): CeremonyChange[] {
  const before = new Map(prev.ceremonies.map((c) => [c.id, c]));
  const changes: CeremonyChange[] = [];
  for (const c of next.ceremonies) {
    const old = before.get(c.id);
    if (!old) continue;
    const fields = diffCeremony(old, c);
    if (fields.length) changes.push({ ceremonyId: c.id, fields });
  }
  return changes;
}

function diffCeremony(a: Ceremony, b: Ceremony): ChangedField[] {
  const out: ChangedField[] = [];
  const da = localParts(a.startsAt, a.timezone);
  const db = localParts(b.startsAt, b.timezone);
  if (da.date !== db.date) out.push("date");
  if (da.time !== db.time) out.push("time");
  if (a.venueName !== b.venueName || a.address !== b.address || a.lat !== b.lat || a.lng !== b.lng) out.push("venue");
  return out;
}

function localParts(iso: string, timeZone: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    d,
  );
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(
    d,
  );
  return { date, time };
}
