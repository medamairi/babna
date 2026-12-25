import { describe, expect, it } from "vitest";
import { pace, penAt, thin, write, type Glyph } from "@/components/invitation/signature/penmanship";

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

describe("pace", () => {
  const line = (points: [number, number][]) => {
    let t = 0;
    return points.map(([x, y], i) => {
      if (i) t += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
      return { x, y, t, down: true };
    });
  };

  it("goes from the first to the last place, never back", () => {
    const g = glyph(DOTTED, 1, 4);
    const w = write([g], g.w, g.h);
    const hand = pace(w, 24);
    let before = 0;
    for (let ms = 0; ms <= hand.total; ms += 5) {
      expect(hand.at(ms)).toBeGreaterThanOrEqual(before);
      before = hand.at(ms);
    }
    expect(hand.at(hand.total)).toBeCloseTo(w.total);
  });

  it("slows down in a tight turn", () => {
    const straight = line(Array.from({ length: 101 }, (_, i) => [i, 0]));
    const bent = line(Array.from({ length: 101 }, (_, i) => (i <= 50 ? [i, 0] : [50, i - 50])));
    expect(pace({ path: bent }, 80).total).toBeGreaterThan(pace({ path: straight }, 80).total);
  });

  it("lifts the pen only between two strokes", () => {
    const g = glyph(DOTTED, 1, 4);
    const w = write([g], g.w, g.h);
    const hand = pace(w, 24);
    const hop = w.path.findIndex((p) => !p.down);
    expect(hand.up(w.path[1].t)).toBe(0);
    expect(hand.up((w.path[hop - 1].t + w.path[hop].t) / 2)).toBeGreaterThan(0);
  });

  it("survives an empty line", () => {
    expect(pace({ path: [] }, 24).at(10)).toBe(0);
  });
});
