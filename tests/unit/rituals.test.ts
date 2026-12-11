import { describe, expect, it } from "vitest";
import { invitationContent, SECTION_KEYS } from "@/lib/content/schemas";
import { buildIcs } from "@/lib/ics";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { MESSAGE_PRESETS, NOTICE_PRESETS } from "@/lib/presets";
import { SIGNATURE_TEMPLATES } from "@/lib/templates";

describe("Ritual templates and page extras (Dec 10 2026)", () => {
  it("ships Fil d'or, the brown Sendouk film, Nuit du henné without opening and the book of our story", () => {
    const gates = Object.fromEntries(SIGNATURE_TEMPLATES.map((t) => [t.code, t.signature?.gate]));
    expect(gates).toMatchObject({ SG18: "trace", SG19: "sendouk", SG20: "none", SG21: "book" });
    const sendouk = SIGNATURE_TEMPLATES.find((t) => t.code === "SG19")!;
    expect(sendouk.signature?.tone).toBe("dark");
    expect(sendouk.signature?.palace).toBe("/signature/sendouk");
    const henna = getDemoInvitation("demo-nuit-du-henne")!.content;
    expect(henna.ceremonies.map((c) => c.kind)).toEqual(["henna"]);
  });

  it("writes a valid calendar file with one event per ceremony, in UTC", () => {
    const demo = getDemoInvitation("demo-roses-blanches")!;
    const ics = buildIcs({
      slug: demo.slug,
      title: "Amira & Youssef",
      ceremonies: demo.content.ceremonies,
      pick: (t) => t.fr ?? "",
      url: "https://babna.tn/demo-roses-blanches",
      now: new Date("2026-12-10T00:00:00Z"),
    });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(demo.content.ceremonies.length);
    expect(ics).toContain("DTSTART:20270710T150000Z"); // 16:00 in Tunis
    expect(ics).toContain("LOCATION:Dar Zarrouk\\, Sidi Bou Saïd");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it("offers presets in both languages and keeps old invitations valid without the new fields", () => {
    for (const p of [...NOTICE_PRESETS, ...Object.values(MESSAGE_PRESETS).flat()]) {
      expect(p.fr.length, p.key).toBeGreaterThan(5);
      expect(p.ar, p.key).toMatch(/[؀-ۿ]/);
      expect(p.ar, p.key).not.toMatch(/[٠-٩]/);
    }
    const old = getDemoInvitation("demo-roses-blanches")!.content;
    expect(invitationContent.safeParse(old).success).toBe(true);
    const withExtras = { ...old, notice: { fr: NOTICE_PRESETS[0].fr }, sections: { ...old.sections, scratchDate: true } };
    expect(invitationContent.safeParse(withExtras).success).toBe(true);
    expect(SECTION_KEYS).toContain("scratchDate");
  });
});
