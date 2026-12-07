import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { HQ_HEIGHT, HQ_WIDTH, importHq, parseHqName } from "../../scripts/import-hq.mjs";
import { illustrationUrl, sceneLayers, ALL_TEMPLATES } from "@/lib/templates";

const dir = mkdtempSync(join(tmpdir(), "babna-hq-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("HQ illustrations", () => {
  it("reads Gemini file names like W1_1.png or J1-palette-2.jpg", () => {
    expect(parseHqName("W1_1.png")).toEqual({ code: "W1", palette: 1 });
    expect(parseHqName("j1-palette-2.JPG")).toEqual({ code: "J1", palette: 2 });
    expect(parseHqName("C3_p3.webp")).toEqual({ code: "C3", palette: 3 });
    expect(parseHqName("W1_4.png")).toBeUndefined();
    expect(parseHqName("notes.txt")).toBeUndefined();
  });

  it("crops any image to the portrait frame as a small WebP", async () => {
    const input = join(dir, "W1_1.png");
    await sharp({ create: { width: 1600, height: 1600, channels: 3, background: "#F1E4C8" } })
      .png()
      .toFile(input);
    const { out, bytes } = await importHq(input, join(dir, "out"), "W1", 1);
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["webp", HQ_WIDTH, HQ_HEIGHT]);
    expect(bytes).toBeLessThan(400_000);
  });

  it("uses the HQ picture with animated sparkles when a palette has one, else the animated scene", () => {
    const base = ALL_TEMPLATES.find((t) => t.code === "W1")!;
    const withHq = { ...base, hq: [0] };
    expect(sceneLayers(withHq, 0)).toEqual({ hq: "/templates-hq/W1/palette-1.webp", fx: "/templates/W1/fx-1.svg" });
    expect(sceneLayers(withHq, 1)).toEqual({ svg: "/templates/W1/palette-2.svg" });
    expect(illustrationUrl(withHq, 0)).toBe("/templates-hq/W1/palette-1.webp");
    expect(illustrationUrl({ ...base, hq: [] }, 0)).toBe("/templates/W1/palette-1.svg");
  });
});
