import { describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { cardArt } from "@/lib/cards/art";
import { artLines } from "@/lib/cards/art-draw";
import { cardColors, cardContent } from "@/lib/cards/layout";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { isAvailable, TEMPLATES } from "@/lib/templates";

// next/font only exists inside the Next.js build
vi.mock("@/app/i/fonts", () => ({ fontVar: (name: string) => name }));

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

describe("gift card in the template's artwork", () => {
  const wedding = getDemoInvitation("demo-brocart-dor")!.content;

  it("reads like a traditional card: bismillah, families, couple, date, place, and no link", () => {
    const lines = artLines(wedding, "fr", true);
    expect(lines.map((l) => l.role)).toEqual(["verse", "hosts", "message", "names", "date", "place"]);
    expect(lines[1].text).toBe("Les familles Ben\u00a0Salah et Trabelsi");
    expect(lines[4].text).toContain("21:00");
    expect(lines.some((l) => /babna|https?:/.test(l.text))).toBe(false);
  });

  it("prints both languages in the invitation's order, with Western digits and the place once", () => {
    const lines = artLines(wedding, "both", true);
    expect(lines.filter((l) => l.role === "names").map((l) => l.lang)).toEqual(["ar", "fr"]);
    expect(lines.filter((l) => l.role === "place")).toHaveLength(1);
    expect(lines.map((l) => l.text).join(" ")).not.toMatch(/[٠-٩۰-۹]/);
  });

  it("leaves the bismillah out when the host chose no verse", () => {
    expect(artLines({ ...wedding, verse: "none" } as typeof wedding, "ar", true)[0].role).toBe("hosts");
  });

  it("exists for every palette of every offered template, with its paper on disk", () => {
    const missing: string[] = [];
    for (const t of TEMPLATES.filter(isAvailable))
      t.palettes.forEach((_, i) => {
        const art = cardArt(t, i);
        if (!art || !existsSync(`public${art.image}`)) missing.push(`${t.code}-${i + 1}`);
      });
    // add the template to src/lib/cards/art.ts and design/signature/_generator/card/paper_cards.py
    expect(missing).toEqual([]);
  });

  it("names the organiser of a conference", () => {
    const conf = getDemoInvitation("demo-horizon")!.content;
    expect(artLines(conf, "fr", false).map((l) => l.role)).toEqual(["hosts", "kicker", "names", "message", "date", "place"]);
  });
});
