import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAvailable, TEMPLATES } from "@/lib/templates";
import { collectionOf, COLLECTIONS, occasionOf, FEATURED_CODES, thumbUrl, CAROUSEL_CODES, OPENING_TILES, paperCardUrl } from "@/lib/templates/gallery";

const offered = TEMPLATES.filter(isAvailable);
import { templateName } from "@/lib/templates/names";

describe("home page", () => {
  it("shows only offered templates in the carousel and the opening tiles, with their small pictures", () => {
    const codes = offered.map((t) => t.code);
    for (const code of [...CAROUSEL_CODES, ...OPENING_TILES.map((o) => o.code)]) expect(codes).toContain(code);
    for (const { code } of OPENING_TILES) expect(existsSync(`public/thumbs/small/${code}.webp`)).toBe(true);
  });

  it("has a paper card picture for every offered template", () => {
    // run scripts/thumbs/cards.mjs for the templates listed here
    expect(offered.filter((t) => !existsSync(`public${paperCardUrl(t.code)}`)).map((t) => t.code)).toEqual([]);
  });
});

describe("template gallery", () => {
  it("names every offered template in Arabic on the Arabic site", () => {
    for (const t of offered) {
      expect(templateName(t, "ar"), t.code).toMatch(/^[\u0600-\u06FF ]+$/);
      expect(templateName(t, "fr")).toBe(t.name);
    }
  });

  it("has a cover and an opened picture in both languages for every palette of every offered template", () => {
    const missing: string[] = [];
    for (const t of offered)
      t.palettes.forEach((_, i) => {
        for (const url of [thumbUrl(t, i, "cover"), thumbUrl(t, i, "inside", "fr"), thumbUrl(t, i, "inside", "ar")])
          if (!existsSync(`public${url}`)) missing.push(url);
      });
    // run scripts/thumbs/list.ts then scripts/thumbs/gallery.mjs for the templates listed here
    expect(missing).toEqual([]);
  });

  it("puts every offered template in a known collection, and features only offered templates", () => {
    const keys = COLLECTIONS.map((c) => c.key);
    for (const t of offered) expect(keys).toContain(collectionOf(t));
    const codes = offered.map((t) => t.code);
    for (const code of FEATURED_CODES) expect(codes).toContain(code);
  });

  it("files birthday templates under their own occasion and collection", () => {
    const birthdays = offered.filter((t) => t.eventTypes.includes("birthday"));
    expect(birthdays.length).toBeGreaterThan(0);
    for (const t of birthdays) {
      expect(occasionOf(t)).toBe("fetes");
      expect(collectionOf(t)).toBe("fetes");
    }
  });
});
