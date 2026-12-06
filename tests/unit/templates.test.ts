import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getDemoInvitation, DEMO_SLUGS } from "@/lib/invitations/demo";
import { getTemplate, isAvailable, LEGACY_TEMPLATE_CODES, sceneLayers, sceneUrl, TEMPLATES } from "@/lib/templates";
import { THEMES } from "@/lib/templates/themes";

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h: string) => {
  const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe("light template library v4", () => {
  it("every template belongs to one of the 4 groups and has a unique code and slug", () => {
    const keys = new Set(THEMES.map((t) => t.key));
    expect(keys.size).toBe(4);
    expect(TEMPLATES.every((t) => keys.has(t.theme))).toBe(true);
    expect(new Set(TEMPLATES.map((t) => t.code)).size).toBe(TEMPLATES.length);
    expect(new Set(TEMPLATES.map((t) => t.slug)).size).toBe(TEMPLATES.length);
  });

  it("is light and eye-friendly: light backgrounds, readable ink", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        expect(lum(p.light), `${t.code} ${p.name} background`).toBeGreaterThan(0.75);
        expect(contrast(p.ink, p.light), `${t.code} ${p.name} ink`).toBeGreaterThan(7);
      }
  });

  it("weddings and professional events never use a dark blue or purple background", () => {
    for (const t of TEMPLATES.filter((t) => t.theme === "mariage" || t.theme === "entreprise"))
      for (const p of t.palettes) expect(lum(p.light), `${t.code} ${p.name}`).toBeGreaterThan(0.85);
  });

  it("ships an animated scene for every template and palette, with reduced motion respected", () => {
    // Signature templates are paper and watercolours, not scenes (tests/unit/signature.test.ts).
    for (const t of TEMPLATES.filter((t) => t.layout !== "signature"))
      t.palettes.forEach((_, i) => {
        const layers = sceneLayers(t, i);
        const animated = [sceneUrl(t, i), ...("hq" in layers ? [layers.fx] : [])];
        for (const url of animated) {
          const file = `public${url}`;
          expect(existsSync(file), file).toBe(true);
          const svg = readFileSync(file, "utf8");
          expect(svg).toContain("@keyframes");
          expect(svg).toContain("prefers-reduced-motion: no-preference");
          expect(svg).not.toMatch(/<script/i);
        }
        if ("hq" in layers) expect(existsSync(`public${layers.hq}`), layers.hq).toBe(true);
      });
  });

  it("has an HQ illustration for every palette of every launch template", () => {
    for (const t of TEMPLATES.filter((t) => t.launch)) expect(t.hq, t.code).toEqual(t.palettes.map((_, i) => i));
  });

  it("keeps old links working and every template usable, pro ones for conferences", () => {
    for (const [from, to] of Object.entries(LEGACY_TEMPLATE_CODES)) expect(getTemplate(from)?.code, from).toBe(to);
    expect(TEMPLATES.every(isAvailable)).toBe(true);
    expect(TEMPLATES.filter((t) => t.theme === "entreprise").every((t) => t.eventTypes[0] === "conference")).toBe(true);
    expect(DEMO_SLUGS).toHaveLength(TEMPLATES.filter((t) => t.launch).length);
    expect(DEMO_SLUGS.every((s) => getDemoInvitation(s))).toBe(true);
    expect(getDemoInvitation("demo-agora")?.content.eventType).toBe("conference");
  });
});
