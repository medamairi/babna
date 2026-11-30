import { describe, expect, it } from "vitest";
import { invitationContent, invitationTitle } from "@/lib/content/schemas";
import { changeSummary } from "@/lib/invitations/change-summary";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { TEMPLATES, LAUNCH_TEMPLATES } from "@/lib/templates";
import { negotiateLocale, pickText } from "@/lib/i18n/config";

describe("content schemas", () => {
  it("accepts every demo invitation", () => {
    for (const t of TEMPLATES) {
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
  it("has 21 templates with 9 launch templates and 3 palettes each", () => {
    expect(TEMPLATES).toHaveLength(21);
    expect(LAUNCH_TEMPLATES.map((t) => t.code).sort()).toEqual(["F1", "F2", "K2", "M2", "N1", "S1", "S2", "T1", "T4"]);
    expect(TEMPLATES.every((t) => t.palettes.length === 3)).toBe(true);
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
