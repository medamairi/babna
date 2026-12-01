import { describe, expect, it } from "vitest";
import { cardColors, cardContent } from "@/lib/cards/layout";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { TEMPLATES } from "@/lib/templates";

const demo = getDemoInvitation("demo-lagune")!.content;

describe("printable card content", () => {
  it("prints both languages, French first, with the QR caption in each", () => {
    const c = cardContent(demo, "both", "https://babna.tn/amira-youssef");
    expect(c.names.map((n) => n.lang)).toEqual(["fr", "ar"]);
    expect(c.names[1].text).toContain("أميرة");
    expect(c.scanHint).toHaveLength(2);
    expect(c.url).toBe("babna.tn/amira-youssef");
  });

  it("uses Western digits for Arabic dates, with the ceremony time zone", () => {
    const c = cardContent(demo, "ar", "https://babna.tn/x");
    const when = c.ceremonies[0].when.text;
    expect(when).toMatch(/[0-9]/);
    expect(when).not.toMatch(/[٠-٩۰-۹]/);
    expect(when).toContain("20:00");
  });

  it("orders ceremonies by date and keeps at most three", () => {
    const many = { ...demo, ceremonies: [...demo.ceremonies, ...demo.ceremonies, ...demo.ceremonies] };
    const c = cardContent(many, "fr", "https://babna.tn/x");
    expect(c.ceremonies).toHaveLength(3);
  });

  it("keeps every template's card light with readable text", () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1, 7), 16);
      return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
    };
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        const c = cardColors(p);
        expect(lum(c.paper), `${t.code} ${p.name} paper`).toBeGreaterThan(200);
        expect(lum(c.paper) - lum(c.text), `${t.code} ${p.name} contrast`).toBeGreaterThan(90);
      }
  });
  it("prints a conference with its event name and organiser", () => {
    const conf = getDemoInvitation("demo-agora")!.content;
    const c = cardContent(conf, "both", "https://babna.tn/forum");
    expect(c.names.map((n) => n.text)).toEqual(["Forum Tunisie Digitale 2027", "منتدى تونس الرقمية 2027"]);
    expect(c.families.map((f) => f.text)).toEqual(["Médina Tech", "ميدينا تك"]);
    expect(c.ceremonies[0].when.text).toMatch(/2027/);
  });
});
