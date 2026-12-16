import type { Ceremony } from "@/lib/content/schemas";

/**
 * iCalendar file (RFC 5545) of an invitation's ceremonies, for iPhone, Outlook and every calendar app that is
 * not Google (Google gets its own link). One VEVENT per ceremony; times in UTC; 4 hours long when no end is set.
 */
export function buildIcs({
  slug,
  title,
  ceremonies,
  pick,
  url,
  now = new Date(),
}: {
  slug: string;
  title: string;
  ceremonies: Ceremony[];
  pick: (t: Ceremony["title"]) => string;
  url: string;
  now?: Date;
}): string {
  const stamp = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const esc = (v: string) =>
    v
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
  const fold = (line: string) => {
    // lines longer than 75 octets are folded (continuation lines start with a space)
    const out: string[] = [];
    let cur = "";
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > 74) {
        out.push(cur);
        cur = " ";
      }
      cur += ch;
    }
    out.push(cur);
    return out.join("\r\n");
  };
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Babna//Invitation//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const c of ceremonies) {
    const start = new Date(c.startsAt);
    if (Number.isNaN(start.getTime())) continue;
    const end = c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 4 * 3600_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${slug}-${c.id}@babna.tn`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(`${pick(c.title)} · ${title}`)}`,
      `LOCATION:${esc([c.venueName, c.address].filter(Boolean).join(", "))}`,
      ...(c.lat !== undefined && c.lng !== undefined ? [`GEO:${c.lat};${c.lng}`] : []),
      `URL:${url}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
