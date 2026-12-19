import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAvailable, TEMPLATES } from "@/lib/templates";
import { collectionOf, COLLECTIONS, occasionOf, FEATURED_CODES, thumbUrl } from "@/lib/templates/gallery";

const offered = TEMPLATES.filter(isAvailable);

describe("template gallery", () => {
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
