import { describe, expect, it } from "vitest";
import { invitationContent, invitationTitle } from "@/lib/content/schemas";
import { changeSummary } from "@/lib/invitations/change-summary";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { ALL_TEMPLATES, TEMPLATES } from "@/lib/templates";
import { negotiateLocale, pickText } from "@/lib/i18n/config";

describe("content schemas", () => {
  it("accepts every demo invitation", () => {
    for (const t of TEMPLATES.filter((t) => t.eventTypes.length > 0)) {
      const demo = getDemoInvitation(`demo-${t.slug}`);
      expect(demo, t.code).toBeDefined();
      expect(invitationContent.safeParse(demo!.content).success, t.code).toBe(true);
    }
  });
  it("requires at least one language per text", () => {
    const demo = structuredClone(getDemoInvitation("demo-lagune")!.content);
    if (demo.eventType !== "wedding") throw new Error("expected wedding");
    demo.partnerA = {};
    expect(invitationContent.safeParse(demo).success).toBe(false);
  });
  it("refuses a song without rights confirmation", () => {
    const demo = structuredClone(getDemoInvitation("demo-lagune")!.content) as Record<string, unknown>;
    demo.song = { kind: "link", url: "https://youtu.be/x", startAt: 0, rightsConfirmed: false };
    expect(invitationContent.safeParse(demo).success).toBe(false);
  });
  it("builds a bilingual title", () => {
    const c = getDemoInvitation("demo-lagune")!.content;
    expect(invitationTitle(c, "fr")).toBe("Amira & Youssef");
    expect(invitationTitle(c, "ar")).toBe("أميرة ويوسف");
  });
});

describe("change summary for the Updated banner", () => {
  it("detects date, time and venue changes per ceremony", () => {
    const prev = getDemoInvitation("demo-lagune")!.content;
    const next = structuredClone(prev);
    next.ceremonies[0].startsAt = "2027-07-09T20:00:00+01:00"; // henna moves one day
    next.ceremonies[1].startsAt = "2027-07-10T21:30:00+01:00"; // party 30 min later
    next.ceremonies[1].venueName = "Salle El Bahja";
    expect(changeSummary(prev, next)).toEqual([
      { ceremonyId: "henna", fields: ["date"] },
      { ceremonyId: "party", fields: ["time", "venue"] },
    ]);
  });
});

describe("catalogue and i18n", () => {
  it("has 28 light library templates plus the Signature flagships, 3 palettes each in the library", () => {
    const library = ALL_TEMPLATES.filter((t) => t.layout !== "signature");
    expect(library).toHaveLength(28);
    // Dec 7 2026: the library is retired, the Signature collection covers every event type.
    expect(TEMPLATES.every((t) => t.layout === "signature")).toBe(true);
    for (const type of ["wedding", "engagement", "conference"] as const)
      expect(
        TEMPLATES.some((t) => t.eventTypes.includes(type)),
        type,
      ).toBe(true);
    // Birthdays: the first ones (Jardin, Agrumes) stay hidden, but Mohamed approved La porte aux ballons and
    // Souffle les bougies on Dec 18 2026, so the catalogue offers birthdays again.
    expect(TEMPLATES.some((t) => t.code === "SG6" || t.code === "SG7")).toBe(false);
    expect(TEMPLATES.some((t) => t.eventTypes.includes("birthday"))).toBe(true);
    expect(ALL_TEMPLATES.some((t) => t.layout === "signature" && t.eventTypes.includes("birthday"))).toBe(true);
    expect(library.every((t) => t.palettes.length === 3 && !t.dark)).toBe(true);
    expect(TEMPLATES.every((t) => t.signature && t.dark === (t.signature.tone === "dark"))).toBe(true);
  });
  it("falls back to the other language and negotiates the locale", () => {
    expect(pickText({ ar: "مرحبا" }, "fr")).toBe("مرحبا");
    expect(negotiateLocale("ar-TN,ar;q=0.9,fr;q=0.8")).toBe("ar");
    expect(negotiateLocale("en-US,en;q=0.9")).toBe("fr");
  });
});

describe("translations", () => {
  it("French and Arabic dictionaries have the same keys", async () => {
    const fr = (await import("@/messages/fr.json")).default;
    const ar = (await import("@/messages/ar.json")).default;
    const keys = (o: object, p = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`],
      );
    expect(keys(ar).sort()).toEqual(keys(fr).sort());
  });
});
