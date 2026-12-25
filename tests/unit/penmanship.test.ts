import { describe, expect, it } from "vitest";
import { penAt, thin, write, type Glyph } from "@/components/invitation/signature/penmanship";

/** A glyph from a drawing: "#" is ink. */
function glyph(rows: string[], way: 1 | -1, scale = 1): Glyph {
  const h = rows.length * scale;
  const w = rows[0].length * scale;
  const a = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (rows[(y / scale) | 0][(x / scale) | 0] === "#") a[y * w + x] = 255;
  return { x: 0, y: 0, w, h, a, way };
}

const DASH = ["..........", ".########.", ".########.", ".########.", ".########.", ".........."];
/** A bar with a dot above it, on the side read first from the left. */
const DOTTED = ["..........", "..#.......", "..........", ".########.", ".########.", ".........."];

describe("thin", () => {
  it("keeps one connected line, one pixel wide", () => {
    const g = glyph(DASH, 1, 3);
    const line = thin(
      Uint8Array.from(g.a, (v) => Number(v > 0)),
      g.w,
      g.h,
    );
    let widest = 0;
    let total = 0;
    for (let x = 0; x < g.w; x++) {
      let n = 0;
      for (let y = 0; y < g.h; y++) n += line[y * g.w + x];
      widest = Math.max(widest, n);
      total += n;
    }
    expect(total).toBeGreaterThan(8);
    expect(widest).toBeLessThanOrEqual(2);
  });
});

describe("write", () => {
  it("goes left to right in French and right to left in Arabic", () => {
    for (const way of [1, -1] as const) {
      const g = glyph(DASH, way, 3);
      const { path } = write([g], g.w, g.h);
      expect(Math.sign(path[path.length - 1].x - path[0].x)).toBe(way);
    }
  });

  it("inks every pixel once, in the order of the pen", () => {
    const g = glyph(DOTTED, -1, 4);
    const { order, when, total } = write([g], g.w, g.h);
    expect(new Set(order).size).toBe(order.length);
    const inked = new Set(order);
    g.a.forEach((v, i) => v && expect(inked.has(i)).toBe(true));
    for (let i = 1; i < when.length; i++) expect(when[i]).toBeGreaterThanOrEqual(when[i - 1]);
    expect(when[when.length - 1]).toBeLessThanOrEqual(total);
  });

  it("puts the dots after the body of the letter, with the pen lifted in between", () => {
    const g = glyph(DOTTED, 1, 4);
    const { path } = write([g], g.w, g.h);
    expect(path[0].y).toBeGreaterThan(11);
    expect(path[path.length - 1].y).toBeLessThan(9);
    expect(path.some((p) => !p.down)).toBe(true);
  });

  it("survives an empty line", () => {
    const { path, order, total } = write([], 10, 10);
    expect([path.length, order.length, total]).toEqual([0, 0, 0]);
  });
});

describe("penAt", () => {
  it("stays between the two ends of the way", () => {
    const path = [
      { x: 0, y: 0, t: 0, down: true },
      { x: 10, y: 0, t: 10, down: true },
    ];
    expect(penAt(path, -5).x).toBe(0);
    expect(penAt(path, 4).x).toBeCloseTo(4);
    expect(penAt(path, 99).x).toBe(10);
  });
});
