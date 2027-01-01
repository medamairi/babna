/**
 * Embroidery drawn stitch by stitch on a canvas (Point de cœur, SG43): satin-stitched figures for the date, a padded
 * heart and the lines of the ornaments. Every stitch is a short gold thread with its own sheen, so the same code
 * sews the date live in the opening, prints it on the card of the page, and rendered the fixed ornaments offline
 * (design/signature/_generator/stitch/render.mjs). Nothing here reads the clock or `Math.random`: the same words always
 * give the same stitches, so the opening ends exactly on the picture the page shows.
 */

type Pt = [number, number];

/** One stitch: from a to b, `w` its thickness, `dome` how rounded the padding under it is (0 flat, 1 round). */
export interface Stitch {
  a: Pt;
  b: Pt;
  w: number;
  dome: number;
  /** Where the needle is meanwhile, when it glides over the shape instead of going from stitch to stitch. */
  at?: Pt;
}

/** Thread colours from shade to glint. */
export type Thread = [string, string, string, string];
export const GOLD: Thread = ["#6E4A14", "#B07F2E", "#E2BC68", "#FFF1C4"];
export const BURGUNDY: Thread = ["#3E0A18", "#7B1C32", "#A93A52", "#E9A3AE"];

/** Light comes from the upper left, as on the linen. */
const LIGHT: Pt = [-0.6, -0.8];

/** Repeatable noise in 0..1 for the nth stitch. */
export function noise(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* ---------- paths ---------- */

/** Flattens "M x y L x y C x1 y1 x2 y2 x y Z" (absolute, space separated) into one polyline per M. */
export function flatten(path: string): Pt[][] {
  const out: Pt[][] = [];
  const parts = path.match(/[MLCZ][^MLCZ]*/g) ?? [];
  let cur: Pt[] = [];
  for (const part of parts) {
    const n = (part.slice(1).match(/-?[\d.]+/g) ?? []).map(Number);
    if (part[0] === "M") {
      cur = [[n[0], n[1]]];
      out.push(cur);
      for (let i = 2; i + 1 < n.length; i += 2) cur.push([n[i], n[i + 1]]);
    } else if (part[0] === "L") {
      for (let i = 0; i + 1 < n.length; i += 2) cur.push([n[i], n[i + 1]]);
    } else if (part[0] === "C") {
      for (let i = 0; i + 5 < n.length; i += 6) {
        const [x0, y0] = cur[cur.length - 1];
        for (let k = 1; k <= 24; k++) {
          const t = k / 24;
          const u = 1 - t;
          cur.push([
            u ** 3 * x0 + 3 * u * u * t * n[i] + 3 * u * t * t * n[i + 2] + t ** 3 * n[i + 4],
            u ** 3 * y0 + 3 * u * u * t * n[i + 1] + 3 * u * t * t * n[i + 3] + t ** 3 * n[i + 5],
          ]);
        }
      }
    } else cur.push([...cur[0]]);
  }
  return out;
}

/** Points every `step` along a polyline, with the direction there and the position 0..1. */
function walk(line: Pt[], step: number): { p: Pt; d: Pt; at: number }[] {
  const seg = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1]));
  const total = seg.reduce((x, y) => x + y, 0);
  const count = Math.max(1, Math.round(total / step));
  const out: { p: Pt; d: Pt; at: number }[] = [];
  let i = 0;
  let before = 0;
  for (let k = 0; k <= count; k++) {
    const s = (k / count) * total;
    while (i < seg.length - 1 && before + seg[i] < s) before += seg[i++];
    const l = seg[i] || 1;
    const t = Math.min(1, (s - before) / l);
    const [a, b] = [line[i], line[i + 1]];
    out.push({
      p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      at: total ? s / total : 0,
    });
  }
  return out;
}

/* ---------- stitches ---------- */

const PITCH = 0.44;

/** A satin column along a line, thicker where the line goes down than across, like a broad pen. */
export function satinLine(line: Pt[], thin: number, thick: number, pitch = PITCH): Stitch[] {
  const pts = walk(line, pitch);
  return pts.map(({ p }, k) => {
    // direction over a few stitches, so that corners fan out instead of crossing
    const from = pts[Math.max(0, k - 2)].p;
    const to = pts[Math.min(pts.length - 1, k + 2)].p;
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const d: Pt = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
    const w = thin + (thick - thin) * Math.abs(d[1]) ** 1.4;
    // a machine's zigzag: straight across the column, every stitch alike
    const n: Pt = [-d[1], d[0]];
    const h = w / 2;
    return { a: [p[0] + n[0] * h, p[1] + n[1] * h], b: [p[0] - n[0] * h, p[1] - n[1] * h], w: pitch, dome: 0.62 };
  });
}

/** Cuts a line at its sharp corners: each side is sewn as its own column, or the stitches would fan out there. */
function corners(line: Pt[]): Pt[][] {
  const out: Pt[][] = [[line[0]]];
  for (let i = 1; i < line.length; i++) {
    out[out.length - 1].push(line[i]);
    if (i === line.length - 1) break;
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
    const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (Math.cos(turn) < 0.75) out.push([b]);
  }
  return out;
}

/** Where two columns meet at a corner, the flatter one runs on to the outer edge and the other stops under it. */
function joined(cols: Pt[][]): Pt[][] {
  const out = cols.map((c) => c.slice());
  const toward = (p: Pt, q: Pt): Pt => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  for (let i = 0; i + 1 < out.length; i++) {
    const [u, v] = [out[i], out[i + 1]];
    const du = toward(u[u.length - 2], u[u.length - 1]);
    const dv = toward(v[0], v[1]);
    const first = Math.max(Math.abs(du[0]), Math.abs(du[1])) >= Math.max(Math.abs(dv[0]), Math.abs(dv[1]));
    const end = u[u.length - 1];
    const on = 1.9;
    const off = -1.3;
    u[u.length - 1] = [end[0] + du[0] * (first ? on : off), end[1] + du[1] * (first ? on : off)];
    v[0] = [end[0] - dv[0] * (first ? off : on), end[1] - dv[1] * (first ? off : on)];
  }
  return out;
}

/** Parallel stitches filling a closed shape, at `angle` degrees. */
export function satinFill(shape: Pt[], angle: number, pitch = PITCH, dome = 1): Stitch[] {
  const t = (angle * Math.PI) / 180;
  const d: Pt = [Math.cos(t), Math.sin(t)];
  const n: Pt = [-d[1], d[0]];
  const v = shape.map((p) => p[0] * n[0] + p[1] * n[1]);
  const out: Stitch[] = [];
  const [lo, hi] = [Math.min(...v), Math.max(...v)];
  for (let y = lo + pitch / 2, k = 0; y < hi; y += pitch, k++) {
    const cuts: number[] = [];
    shape.forEach((p, i) => {
      const j = (i + 1) % shape.length;
      if (v[i] < y === v[j] < y) return;
      const f = (y - v[i]) / (v[j] - v[i]);
      const q = shape[j];
      cuts.push((p[0] + (q[0] - p[0]) * f) * d[0] + (p[1] + (q[1] - p[1]) * f) * d[1]);
    });
    cuts.sort((x, z) => x - z);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const j = 0;
      const at = (x: number): Pt => [x * d[0] + y * n[0], x * d[1] + y * n[1]];
      if (cuts[i + 1] - cuts[i] > 0.4) out.push({ a: at(cuts[i] + j), b: at(cuts[i + 1] + j), w: pitch, dome });
    }
  }
  return out;
}

/** A machine's fill (tatami): close rows of equal stitches, each row shifted, so that the needle points draw bricks. */
export function tatami(shape: Pt[], angle: number, pitch = PITCH, length = 3.4): Stitch[] {
  return satinFill(shape, angle, pitch, 0.25).flatMap((st, k) => {
    const l = Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1]);
    const at = (x: number): Pt => [st.a[0] + ((st.b[0] - st.a[0]) * x) / l, st.a[1] + ((st.b[1] - st.a[1]) * x) / l];
    const cuts = [0];
    // measured across the whole cloth, so that the rows line up
    const t = (angle * Math.PI) / 180;
    const from = st.a[0] * Math.cos(t) + st.a[1] * Math.sin(t);
    for (let x = length * (Math.ceil(from / length) + (k % 4) / 4) - from; x < l; x += length)
      if (x > 0.5 && l - x > 0.5) cuts.push(x);
    cuts.push(l);
    return cuts.slice(1).map((x, i) => ({ a: at(cuts[i] + 0.1), b: at(x - 0.1), w: pitch, dome: 0.3 }));
  });
}

/** Back stitch: short stitches end to end along a line. */
export function backStitch(line: Pt[], length: number, w: number): Stitch[] {
  const pts = walk(line, length);
  return pts.slice(1).map(({ p }, i) => {
    const q = pts[i].p;
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    const g = Math.min(0.3, (w * 0.22) / l);
    const lerp = (t: number): Pt => [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t];
    return { a: lerp(g), b: lerp(1 - g), w, dome: 0.5 };
  });
}

/* ---------- drawing ---------- */

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function shade(thread: Thread, v: number): string {
  const x = Math.max(0, Math.min(0.999, v)) * 3;
  const i = Math.floor(x);
  const [a, b] = [rgb(thread[i]), rgb(thread[i + 1])];
  return `rgb(${a.map((c, k) => Math.round(c + (b[k] - c) * (x - i))).join(" ")})`;
}

/** Draws one stitch; `n` seeds its small differences. */
export function drawStitch(ctx: CanvasRenderingContext2D, st: Stitch, thread: Thread, n: number) {
  const { a, b, w, dome } = st;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const d: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  // silk shines across its length: brightest when the thread runs across the light
  const along = d[0] * LIGHT[0] + d[1] * LIGHT[1];
  const sheen = 0.34 + 0.3 * (1 - along * along) + (noise(n) - 0.5) * 0.03;
  // the padding under the stitch turns one end to the light and the other away
  const side = along * dome * 0.34;
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  g.addColorStop(0, shade(thread, sheen - 0.2 * dome - side));
  g.addColorStop(0.24, shade(thread, sheen + 0.08 - side * 0.8));
  g.addColorStop(0.5 - side * 0.5, shade(thread, sheen + 0.26));
  g.addColorStop(0.78, shade(thread, sheen + 0.04 + side * 0.8));
  g.addColorStop(1, shade(thread, sheen - 0.22 * dome + side));
  ctx.lineCap = "round";
  const line = (width: number, style: string | CanvasGradient, dx = 0, dy = 0) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = style;
    ctx.beginPath();
    ctx.moveTo(a[0] + dx, a[1] + dy);
    ctx.lineTo(b[0] + dx, b[1] + dy);
    ctx.stroke();
  };
  line(w * 1.5, shade(thread, 0.05));
  line(w * 1.08, g);
  // the glint on the upper side of the thread
  const up = d[1] * LIGHT[0] - d[0] * LIGHT[1] > 0 ? 1 : -1;
  ctx.globalAlpha = 0.42;
  line(w * 0.26, shade(thread, sheen + 0.42), d[1] * w * 0.22 * up, -d[0] * w * 0.22 * up);
  ctx.globalAlpha = 1;
}

/** The soft shadow a stitch throws on the cloth; drawn on its own small layer, blurred by enlarging it. */
export function drawStitchShadow(ctx: CanvasRenderingContext2D, st: Stitch) {
  ctx.lineCap = "round";
  ctx.lineWidth = st.w * 2.4;
  ctx.strokeStyle = "#3a2408";
  ctx.beginPath();
  ctx.moveTo(st.a[0] + 0.7, st.a[1] + 1);
  ctx.lineTo(st.b[0] + 0.7, st.b[1] + 1);
  ctx.stroke();
}

/**
 * Puts stitches in order from one side to the other, while the needle glides once over them along `mid`: a needle that
 * ran after every row and every curve shook the whole machine (Mohamed, Jan 1 2027).
 */
function gliding(list: Stitch[], mid: number, back = false): Stitch[] {
  const x = (st: Stitch) => (st.a[0] + st.b[0]) / 2;
  const way = back ? -1 : 1;
  const sorted = [...list].sort((p, q) => way * (x(p) - x(q)));
  if (!sorted.length) return [];
  const [from, to] = [x(sorted[0]), x(sorted[sorted.length - 1])];
  return sorted.map((st, i) => ({ ...st, at: [from + ((to - from) * i) / sorted.length, mid] as Pt }));
}

/** Lean of the stitches that fill letters, in degrees from the line of writing. */
const LEAN = -72;

/**
 * Fills any lettering with satin: close stitches across the letters, in the order one reads. `ink` says whether there
 * is ink at x, y, over a box of w by h; the needle glides along `mid`.
 */
export function sewInk(
  ink: (x: number, y: number) => boolean,
  w: number,
  h: number,
  mid: number,
  rtl = false,
): Stitch[] {
  const t = (LEAN * Math.PI) / 180;
  const d: Pt = [Math.cos(t), Math.sin(t)];
  const slope = d[0] / d[1];
  const out: Stitch[] = [];
  const reach = Math.abs(slope * h);
  const columns = Math.ceil((w + 2 * reach) / PITCH);
  const step = 0.16;
  for (let c = 0; c < columns; c++) {
    const k = rtl ? columns - 1 - c : c;
    // the foot of this column on the line `mid`
    const x0 = k * PITCH - reach;
    const at: Pt = [Math.max(0, Math.min(w, x0)), mid];
    let from: number | undefined;
    for (let y = 0; y <= h + step; y += step) {
      const on = y <= h && ink(x0 + (y - mid) * slope, y);
      if (on) from ??= y;
      else if (from !== undefined) {
        const to = y - step;
        // a very long stitch would hang loose: it is held down on the way, higher in one column than in the next
        const cuts = [from];
        for (let q = from + 7 + (k % 3) * 1.6; q < to - 3; q += 8) cuts.push(q);
        cuts.push(to);
        if (to - from > 0.3)
          cuts.slice(1).forEach((z, i) => {
            const point = (v: number): Pt => [x0 + (v - mid) * slope, v];
            out.push({ a: point(cuts[i]), b: point(z), w: PITCH, dome: 0.6, at });
          });
        from = undefined;
      }
    }
  }
  return out;
}

/* ---------- the date and its heart ---------- */

/** Centre lines of the figures in a 20 x 32 box. */
const FIGURES: Record<string, string> = {
  "0": "M10 2 C5.4 2 2.6 8 2.6 16 C2.6 24 5.4 30 10 30 C14.6 30 17.4 24 17.4 16 C17.4 8 14.6 2 10 2 Z",
  "1": "M5.4 7.6 C8 6.4 10 4.6 11 2.2 L11 29.8 M6.4 30 L15.6 30",
  "2": "M3.6 9.4 C3.8 4.8 6.6 2 10.4 2 C14.6 2 17 4.8 16.8 9 C16.4 15.4 8 21 3.2 29.6 L17.4 29.6",
  "3": "M3.8 7 C4.8 3.6 7.2 2 10 2 C14 2 16.4 4.6 16.2 8.4 C16 12.6 12.6 14.8 8.6 15 C13.8 15 17.4 17.8 17.4 22.4 C17.4 27.2 14.2 30 9.8 30 C6 30 3.4 28 2.8 24.6",
  "4": "M13.4 2.2 C10.6 9 7 15.6 2.4 21.6 L18 21.6 M13.4 2.2 L13.4 30",
  "5": "M16.2 2.4 L6.2 2.4 L5 14.4 C6.6 12.8 8.6 12.2 10.4 12.2 C14.8 12.2 17.4 15.6 17.4 20.6 C17.4 26.4 14.2 30 9.6 30 C6 30 3.6 28.4 2.8 25.2",
  "6": "M15.8 5.4 C14.6 3 12.8 2 10.8 2 C5.6 2 2.8 9 2.8 17.6 C2.8 25.6 5.6 30 10.2 30 C14.6 30 17.4 26.6 17.4 21.6 C17.4 16.8 14.6 13.8 10.6 13.8 C6.8 13.8 3.8 16.6 3 20.4",
  "7": "M2.8 2.6 L17.2 2.6 C12.4 10.4 9 19.6 8.2 30",
  "8": "M10 15 C6.4 13.8 4.2 11.6 4.2 8.4 C4.2 4.4 6.6 2 10 2 C13.4 2 15.8 4.4 15.8 8.4 C15.8 11.6 13.6 13.8 10 15 C5.4 16.4 2.8 19 2.8 22.8 C2.8 27.2 5.8 30 10 30 C14.2 30 17.2 27.2 17.2 22.8 C17.2 19 14.6 16.4 10 15 Z",
  "9": "M4.2 26.6 C5.4 29 7.2 30 9.2 30 C14.4 30 17.2 23 17.2 14.4 C17.2 6.4 14.4 2 9.8 2 C5.4 2 2.6 5.4 2.6 10.4 C2.6 15.2 5.4 18.2 9.4 18.2 C13.2 18.2 16.2 15.4 17 11.6",
};
const ADVANCE = 23.4;
const DOT_ADVANCE = 21;

/** Size of the embroidered block, in its own units: the figures on the first line, the heart under them. */
export const BLOCK = { w: 232, h: 72, dateH: 32, heart: { x: 116, y: 58, r: 11 } };

/** Outline of a heart centred on x, y; r is half its width. */
export function heartShape(x: number, y: number, r: number): Pt[] {
  const k = r / 11;
  return flatten(
    "M0 10.5 C-3 7.6 -11 2.4 -11 -3.6 C-11 -7.4 -8.4 -9.6 -5.4 -9.6 C-2.8 -9.6 -0.9 -8 0 -5.8 C0.9 -8 2.8 -9.6 5.4 -9.6 C8.4 -9.6 11 -7.4 11 -3.6 C11 2.4 3 7.6 0 10.5 Z",
  )[0].map(([a, b]) => [x + a * k, y + b * k]);
}

/** Stitches of a date such as "12.06.2027" (always Western figures, left to right in Arabic too), then of the heart. */
export function sewDate(date: string | undefined): { date: Stitch[]; heart: Stitch[] } {
  const out: Stitch[] = [];
  if (date) {
    const chars = [...date].filter((c) => c === "." || FIGURES[c]);
    const width = chars.reduce((s, c) => s + (c === "." ? DOT_ADVANCE : ADVANCE), 0) - 3.4;
    let x = (BLOCK.w - width) / 2;
    for (const c of chars) {
      if (c === ".") {
        const r = 2.9;
        const cx = x + (DOT_ADVANCE - 3.4) / 2;
        const ring: Pt[] = Array.from({ length: 28 }, (_, i) => {
          const t = (i / 28) * Math.PI * 2;
          return [cx + Math.cos(t) * r, 27.8 + Math.sin(t) * r];
        });
        out.push(...gliding(satinFill(ring, 0), BLOCK.dateH * 0.6));
        x += DOT_ADVANCE;
      } else {
        const figure = flatten(FIGURES[c])
          .flatMap((l) => joined(corners(l)))
          .flatMap((line) =>
            satinLine(
              line.map(([a, b]) => [a + x, b]),
              4.3,
              4.9,
            ),
          );
        out.push(...gliding(figure, BLOCK.dateH * 0.55));
        x += ADVANCE;
      }
    }
  }
  return { date: out, heart: sewHeart(date ? BLOCK.heart : { x: BLOCK.w / 2, y: 34, r: 26 }) };
}

/** A filled heart with its border: as a machine fills a shape, even rows, then a satin border all around. */
export function sewHeart({ x, y, r }: { x: number; y: number; r: number }): Stitch[] {
  const shape = heartShape(x, y, r);
  return [
    ...gliding(tatami(shape, LEAN), y - r * 0.1),
    ...gliding(satinLine(heartShape(x, y, r * 0.97), r * 0.2, r * 0.2), y - r * 0.1, true),
  ];
}
