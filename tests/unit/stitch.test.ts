import { describe, expect, it } from "vitest";
import { sewDate, sewHeart, sewInk, type Stitch } from "@/components/invitation/signature/stitch";

/** Times the needle changes direction from left to right. */
const turns = (list: Stitch[]) => {
  let n = 0;
  let way = 0;
  list.slice(1).forEach((st, i) => {
    const d = Math.sign(Math.round((st.at![0] - list[i].at![0]) * 1000));
    if (d && way && d !== way) n++;
    if (d) way = d;
  });
  return n;
};

describe("embroidery of Point de cœur", () => {
  it("sews the date in one glide from left to right, then the heart", () => {
    const { date, heart } = sewDate("12.06.2027");
    expect(date.length).toBeGreaterThan(800);
    expect(turns(date)).toBeLessThanOrEqual(1);
    expect(turns(heart)).toBe(1); // over the filling, and back with the border
  });

  it("does not run after the rows of a large heart", () => {
    expect(turns(sewHeart({ x: 116, y: 34, r: 26 }))).toBe(1);
  });

  it("fills lettering in the order one reads, in both scripts", () => {
    // two bars, as two letters
    const ink = (x: number, y: number) => y > 5 && y < 25 && ((x > 10 && x < 16) || (x > 40 && x < 46));
    const mid = (st: Stitch) => (st.a[0] + st.b[0]) / 2;
    const latin = sewInk(ink, 60, 30, 15);
    const arabic = sewInk(ink, 60, 30, 15, true);
    expect(mid(latin[0])).toBeLessThan(20);
    expect(mid(latin.at(-1)!)).toBeGreaterThan(36);
    expect(mid(arabic[0])).toBeGreaterThan(36);
    expect(mid(arabic.at(-1)!)).toBeLessThan(20);
    expect(turns(latin)).toBe(0);
    // no thread hangs loose, none leaves the ink
    for (const st of latin) {
      expect(Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1])).toBeLessThan(14);
      expect(ink(mid(st), (st.a[1] + st.b[1]) / 2)).toBe(true);
    }
  });
});
