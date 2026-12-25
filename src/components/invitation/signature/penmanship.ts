/**
 * Handwriting worked out from any text in any calligraphic face (À la plume, SG44). A font only gives the shape of the
 * letters, not the way a hand draws them, so the way is found from the picture of each letter: the shape is thinned to
 * its middle line, the line is walked as a pen would walk it (from the side one reads from, straight on at crossings,
 * short branches first, dots last), and every drop of ink takes the moment the pen passes closest to it. The names are
 * the host's own, French or Arabic, so nothing can be prepared in advance; a line takes a few milliseconds.
 * No library, no clock, no `Math.random`, and no canvas in here: it works on plain arrays (tests/unit/penmanship.test.ts).
 */

/** One picture of a letter (or of a joined Arabic word): coverage 0..255, placed at x, y in the line. */
export interface Glyph {
  x: number;
  y: number;
  w: number;
  h: number;
  a: Uint8Array | Uint8ClampedArray;
  /** 1: drawn from left to right; -1: from right to left (Arabic words). */
  way: 1 | -1;
}

/** Where the pen is: position, moment (in units of about one pixel of road), and whether it touches the paper. */
export interface PenPoint {
  x: number;
  y: number;
  t: number;
  down: boolean;
}

export interface Written {
  /** The way of the pen over the whole line. */
  path: PenPoint[];
  /** Pixels of the line (y * w + x) in the order the ink reaches them, and the moment of each. */
  order: Uint32Array;
  when: Float32Array;
  /** Length of the whole line, in the units of `t`. */
  total: number;
}

const INK = 90;
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

/** Zhang and Suen's thinning: what is left is one pixel wide. The shape needs an empty border of one pixel. */
export function thin(shape: Uint8Array, w: number, h: number): Uint8Array {
  const b = shape.slice();
  let list: number[] = [];
  for (let i = 0; i < b.length; i++) if (b[i]) list.push(i);
  // neighbours from the north, clockwise
  const n = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      const gone: number[] = [];
      for (const i of list) {
        const x = i % w;
        if (x === 0 || x === w - 1 || i < w || i >= w * (h - 1)) continue;
        let count = 0;
        let turns = 0;
        for (let k = 0; k < 8; k++) {
          const p = b[i + n[k]];
          count += p;
          if (!p && b[i + n[(k + 1) % 8]]) turns++;
        }
        if (count < 2 || count > 6 || turns !== 1) continue;
        const [N, E, S, W] = [b[i + n[0]], b[i + n[2]], b[i + n[4]], b[i + n[6]]];
        if (pass === 0 ? (N && E && S) || (E && S && W) : (N && E && W) || (N && S && W)) continue;
        gone.push(i);
      }
      if (gone.length) {
        changed = true;
        for (const i of gone) b[i] = 0;
        list = list.filter((i) => b[i]);
      }
    }
  }
  return b;
}

/** Labels the connected parts of a shape; returns the pixels of each. */
function parts(shape: Uint8Array, w: number): number[][] {
  const seen = new Uint8Array(shape.length);
  const out: number[][] = [];
  for (let i = 0; i < shape.length; i++) {
    if (!shape[i] || seen[i]) continue;
    const part = [i];
    seen[i] = 1;
    for (let k = 0; k < part.length; k++) {
      for (let d = 0; d < 8; d++) {
        const j = part[k] + DY[d] * w + DX[d];
        if (shape[j] && !seen[j]) {
          seen[j] = 1;
          part.push(j);
        }
      }
    }
    out.push(part);
  }
  return out;
}

/** Walks one connected middle line; returns its strokes as lists of pixels. `way` is 1 left to right, -1 right to left. */
function walkPart(line: Uint8Array, part: number[], w: number, way: 1 | -1): number[][] {
  // 1: still to walk, 0: nothing or done
  const left = new Uint8Array(line.length);
  for (const i of part) left[i] = 1;
  const around = (i: number) => {
    const out: number[] = [];
    for (let d = 0; d < 8; d++) if (left[i + DY[d] * w + DX[d]]) out.push(d);
    return out;
  };
  // the pen starts at a free end, on the side one reads from, rather at the top
  let start = part[0];
  let best = Infinity;
  for (const i of part) {
    const ends = around(i).length;
    const score = way * (i % w) + 0.45 * Math.floor(i / w) + (ends <= 1 ? 0 : 40);
    if (score < best) {
      best = score;
      start = i;
    }
  }
  /** What can still be reached from `i` without passing by `from`: its size and how far along the reading it goes. */
  const reach = (i: number, from: number) => {
    const seen = new Set([i]);
    const todo = [i];
    let far = -Infinity;
    for (let k = 0; k < todo.length; k++) {
      far = Math.max(far, way * (todo[k] % w));
      for (let d = 0; d < 8; d++) {
        const j = todo[k] + DY[d] * w + DX[d];
        if (
          left[j] &&
          !seen.has(j) &&
          Math.max(Math.abs((j % w) - (from % w)), Math.abs(((j / w) | 0) - ((from / w) | 0))) > 1
        ) {
          seen.add(j);
          todo.push(j);
        }
      }
    }
    return { seen, far, size: todo.length };
  };

  const strokes: number[][] = [];
  const forks: number[] = [];
  let stroke = [start];
  left[start] = 0;
  let at = start;
  for (;;) {
    const next = around(at);
    if (!next.length) {
      strokes.push(stroke);
      // back to the last crossing with something left to draw
      let fork = -1;
      while (forks.length) {
        const f = forks[forks.length - 1];
        if (around(f).length) {
          fork = f;
          break;
        }
        forks.pop();
      }
      if (fork < 0) break;
      at = fork;
      stroke = [at];
      continue;
    }
    // direction of the last few steps
    const back = stroke[Math.max(0, stroke.length - 7)];
    const vx = (at % w) - (back % w);
    const vy = ((at / w) | 0) - ((back / w) | 0);
    const vl = Math.hypot(vx, vy) || 1;
    const straight = (d: number) => (vx * DX[d] + vy * DY[d]) / vl / Math.hypot(DX[d], DY[d]);
    // neighbours that touch each other are one way on; the others are branches
    const groups: number[][] = [];
    for (const d of next) {
      const g = groups.find((q) => q.some((e) => Math.min(Math.abs(e - d), 8 - Math.abs(e - d)) === 1));
      if (g) g.push(d);
      else groups.push([d]);
    }
    if (groups.length > 1 && Math.min(Math.abs(groups[0][0] - groups[groups.length - 1].at(-1)!), 8) === 7)
      groups[0].push(...groups.pop()!);
    const step = (g: number[]) => {
      // straight neighbours before diagonal ones, so that no corner is left behind
      const flat = g.filter((d) => d % 2 === 0);
      const from = flat.length ? flat : g;
      return from.reduce((a, d) => (straight(d) > straight(a) ? d : a));
    };
    let pick = step(groups[0]);
    if (groups.length > 1) {
      forks.push(at);
      const ways = groups.map((g) => {
        const d = step(g);
        const i = at + DY[d] * w + DX[d];
        return { d, i, ...reach(i, at) };
      });
      ways.sort((a, b) => {
        const loop = a.seen.has(b.i) || b.seen.has(a.i);
        return loop ? straight(b.d) - straight(a.d) : a.far - b.far;
      });
      pick = ways[0].d;
    }
    at += DY[pick] * w + DX[pick];
    left[at] = 0;
    stroke.push(at);
  }
  // crumbs left beside a corner are not strokes
  return strokes.filter((q, i) => i === 0 || q.length > 5);
}

/** Works out how a line of glyphs, given in writing order, is written. `w`, `h`: size of the line. */
export function write(glyphs: Glyph[], w: number, h: number): Written {
  const when = new Float32Array(w * h).fill(-1);
  const inked = new Uint8Array(w * h);
  const path: PenPoint[] = [];
  let t = 0;

  const lay = (stroke: { x: number; y: number }[]) => {
    // the hand is smoother than the pixels
    const soft = stroke.map((_, i) => {
      const r = Math.min(4, i, stroke.length - 1 - i);
      let [x, y] = [0, 0];
      for (let k = i - r; k <= i + r; k++) {
        x += stroke[k].x;
        y += stroke[k].y;
      }
      return { x: x / (2 * r + 1), y: y / (2 * r + 1) };
    });
    const last = path[path.length - 1];
    if (last) {
      // the pen lifts and crosses quickly to the next stroke
      const d = Math.hypot(soft[0].x - last.x, soft[0].y - last.y);
      if (d > 2) {
        t += Math.min(d * 0.45, 46) + 3;
        path.push({ ...soft[0], t, down: false });
      }
    }
    const moments: number[] = [];
    soft.forEach((p, i) => {
      if (i) t += Math.hypot(p.x - soft[i - 1].x, p.y - soft[i - 1].y);
      moments.push(t);
      path.push({ ...p, t, down: true });
    });
    return moments;
  };

  for (const g of glyphs) {
    const way = g.way;
    // the glyph with an empty border around it
    const [gw, gh] = [g.w + 2, g.h + 2];
    const shape = new Uint8Array(gw * gh);
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < g.w; x++) {
        if (g.a[y * g.w + x] < INK) continue;
        shape[(y + 1) * gw + x + 1] = 1;
        const [lx, ly] = [x + g.x, y + g.y];
        if (lx >= 0 && ly >= 0 && lx < w && ly < h) inked[ly * w + lx] = 1;
      }
    const bodies = parts(shape, gw);
    if (!bodies.length) continue;
    const line = thin(shape, gw, gh);
    const largest = Math.max(...bodies.map((q) => q.length));
    const placed = bodies.map((pixels) => {
      let edge = Infinity;
      for (const i of pixels) edge = Math.min(edge, way * (i % gw));
      return { pixels, edge, dot: pixels.length < largest * 0.16 };
    });
    // dots, accents and hamzas once the letters are there
    placed.sort((a, b) => Number(a.dot) - Number(b.dot) || a.edge - b.edge);
    for (const { pixels } of placed) {
      const middle = pixels.filter((i) => line[i]);
      if (!middle.length) middle.push(pixels[pixels.length >> 1]);
      const fresh: number[] = [];
      for (const stroke of walkPart(line, middle, gw, way)) {
        const at = lay(stroke.map((i) => ({ x: (i % gw) - 1 + g.x, y: ((i / gw) | 0) - 1 + g.y })));
        stroke.forEach((i, k) => {
          const x = (i % gw) - 1 + g.x;
          const y = ((i / gw) | 0) - 1 + g.y;
          const j = y * w + x;
          if (x < 0 || y < 0 || x >= w || y >= h || when[j] >= 0) return;
          when[j] = at[k];
          fresh.push(j);
        });
      }
      // the ink spreads from the middle line to the edges of this part
      const mine = new Set(pixels.map((i) => (((i / gw) | 0) - 1 + g.y) * w + (i % gw) - 1 + g.x));
      for (let k = 0; k < fresh.length; k++)
        for (let d = 0; d < 8; d++) {
          const j = fresh[k] + DY[d] * w + DX[d];
          if (when[j] < 0 && mine.has(j)) {
            when[j] = when[fresh[k]];
            fresh.push(j);
          }
        }
    }
  }

  // the soft rim of the letters: a few pixels around the ink
  let ring: number[] = [];
  for (let i = 0; i < when.length; i++) if (when[i] >= 0) ring.push(i);
  for (let r = 0; r < 4; r++) {
    const next: number[] = [];
    for (const i of ring) {
      const x = i % w;
      for (let d = 0; d < 8; d++) {
        const j = i + DY[d] * w + DX[d];
        if (j < 0 || j >= when.length || when[j] >= 0 || Math.abs((j % w) - x) > 1) continue;
        when[j] = when[i];
        next.push(j);
      }
    }
    ring = next;
  }
  const order: number[] = [];
  for (let i = 0; i < when.length; i++) if (when[i] >= 0) order.push(i);
  const sorted = Uint32Array.from(order).sort((a, b) => when[a] - when[b]);
  return { path, order: sorted, when: Float32Array.from(sorted, (i) => when[i]), total: t };
}

/** Where the pen is at moment `t` of a line. */
export function penAt(path: PenPoint[], t: number): PenPoint {
  if (t <= path[0].t) return path[0];
  let lo = 0;
  let hi = path.length - 1;
  if (t >= path[hi].t) return path[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const [a, b] = [path[lo], path[hi]];
  const k = (t - a.t) / Math.max(1e-6, b.t - a.t);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, t, down: b.down };
}
