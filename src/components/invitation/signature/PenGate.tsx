"use client";

import { useEffect, useMemo, useRef } from "react";
import { glide, pace, penAt, write, type Glyph, type Written } from "./penmanship";
import s from "./signature.module.css";

const ART = "/signature/plume";
/** Width of one paper tile, in CSS px (also the background-size of .penHero). */
const TILE = 300;

export interface PenWords {
  lead: string;
  nameA: string;
  nameB: string;
  and: string;
  event: string;
  /** The date in words; left out when the host hides it under a foil to scratch. */
  date?: string;
  arabic: boolean;
  ink: string;
}

type Pt = [number, number];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPt = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/* ---------- the objects ---------- */

/** The two pens, lying with the nib to the left. `tip` in the picture's pixels, `len` its length there, `size` on the
 *  card in px, `hold` the angle of the hand that writes, `rest` the angle it lies at. */
const PENS = {
  quill: { src: "quill", tip: [18, 198] as Pt, len: 1300, size: 290, hold: -0.98, rest: -0.4 },
  reed: { src: "reed", tip: [8, 53] as Pt, len: 1488, size: 300, hold: -0.86, rest: -0.36 },
};

interface Sprite {
  img: HTMLImageElement;
  /** The same shape in shadow, small: enlarging it makes it soft. */
  shade: HTMLCanvasElement;
}

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

function sprite(img: HTMLImageElement, k = 0.1): Sprite {
  const shade = document.createElement("canvas");
  // room for the blur around the shape
  shade.width = Math.ceil(img.naturalWidth * k) + 4;
  shade.height = Math.ceil(img.naturalHeight * k) + 4;
  const x = shade.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(img, 2, 2, img.naturalWidth * k, img.naturalHeight * k);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = "#3a2410";
  x.fillRect(0, 0, shade.width, shade.height);
  return { img, shade };
}

/* ---------- the lines of the invitation ---------- */

interface Line {
  text: string;
  size: number;
  font: string;
  arabic: boolean;
  /** Left edge and baseline of the text on the card, its width. */
  x: number;
  base: number;
  width: number;
  words: { text: string; x: number }[];
  swash?: boolean;
  /** Written by the pen, stroke by stroke: the names. The small lines come up by themselves. */
  hand: boolean;
}

/** The flourish under the date, drawn with a pen that opens on the way down; `u` is its width. */
function swash(c: CanvasRenderingContext2D, cx: number, cy: number, u: number) {
  const curve = (a: Pt, b: Pt, d: Pt, e: Pt) =>
    Array.from({ length: 70 }, (_, i): Pt => {
      const t = i / 69;
      const v = 1 - t;
      return [0, 1].map((k) => v ** 3 * a[k] + 3 * v * v * t * b[k] + 3 * v * t * t * d[k] + t ** 3 * e[k]) as Pt;
    });
  const way = [
    ...curve([-50, 3], [-34, -9], [-20, -6], [-9, 3]),
    ...curve([-9, 3], [1, 11], [12, 9], [10, 0]),
    ...curve([10, 0], [8, -9], [-8, -9], [-10, 0]),
    ...curve([-10, 0], [-12, 9], [-1, 11], [9, 3]),
    ...curve([9, 3], [20, -6], [34, -9], [50, 3]),
  ];
  const k = u / 100;
  way.forEach((p, i) => {
    if (!i) return;
    const q = way[i - 1];
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    c.lineWidth = (0.7 + 1.9 * Math.max(0, (p[1] - q[1]) / l)) * Math.max(1, k);
    c.beginPath();
    c.moveTo(cx + q[0] * k, cy + q[1] * k);
    c.lineTo(cx + p[0] * k, cy + p[1] * k);
    c.stroke();
  });
}

const isArabic = (text: string) => /[\u0600-\u06ff]/.test(text);

/** Places the lines on a card of w x h; the pen and the inkwell keep the bottom of the card. */
function layout(
  words: PenWords,
  w: number,
  h: number,
  fonts: { fr: string; ar: string },
): { lines: Line[]; k: number } {
  const c = document.createElement("canvas").getContext("2d")!;
  const k = clamp(Math.min(w / 390, h / 780), 0.82, 1.22);
  const room = w - 58 * k;
  const fontOf = (text: string, size: number, bold: boolean) =>
    isArabic(text) ? `${bold ? 700 : 400} ${size}px ${fonts.ar}` : `400 ${size}px ${fonts.fr}`;
  const fit = (text: string, size: number, bold: boolean) => {
    c.font = fontOf(text, size, bold);
    return Math.min(size, (size * room) / Math.max(1, c.measureText(text).width));
  };
  const ar = words.arabic;
  const names = [words.nameA, words.nameB].filter((n) => n.trim());
  const big = Math.min(92 * k, ...names.map((n) => fit(n, (isArabic(n) ? 84 : 92) * k, true)));
  const small = (ar ? 29 : 32) * k;
  // [text, size, height of its band, baseline in the band]
  const rows: {
    text: string;
    size: number;
    band: number;
    base: number;
    bold: boolean;
    hand: boolean;
    swash?: boolean;
  }[] = [];
  const row = (text: string, size: number, band: number, base: number, bold = false, hand = bold) =>
    text.trim() && rows.push({ text, size, band: size * band, base: size * base, bold, hand });
  row(words.lead, fit(words.lead, small, false), 1.75, 1.05);
  const tall = Math.max(big, 40 * k);
  row(words.nameA, big, (ar ? 1.3 : 1.12) * (tall / big), ar ? 0.98 : 0.86, true);
  if (words.nameB.trim()) {
    row(words.and, big * (ar ? 0.7 : 0.56), ar ? 0.95 : 0.98, ar ? 0.62 : 0.8, ar, true);
    row(words.nameB, big, (ar ? 1.42 : 1.3) * (tall / big), ar ? 0.98 : 0.86, true);
  }
  row(words.event, fit(words.event, small, false), 1.6, 1);
  if (words.date) row(words.date, fit(words.date, small * 1.08, false), 1.45, 1);
  rows.push({ text: "", size: 24 * k, band: 34 * k, base: 14 * k, bold: false, hand: true, swash: true });

  const top = h * 0.085 + 26 * k;
  const bottom = h - 214 * k;
  const need = rows.reduce((a, r) => a + r.band, 0);
  const shrink = Math.min(1, (bottom - top) / need);
  const air = Math.min(Math.max(0, bottom - top - need * shrink) / (rows.length + 1), 16 * k);
  let y = top + Math.max(0, bottom - top - need * shrink - air * (rows.length + 1)) / 2 + air;
  const lines = rows.map((r): Line => {
    const size = r.size * shrink;
    const base = y + r.base * shrink;
    y += r.band * shrink + air;
    if (r.swash) {
      const width = 124 * k * shrink;
      return {
        text: "",
        size,
        font: "",
        arabic: false,
        x: (w - width) / 2,
        base,
        width,
        words: [],
        hand: true,
        swash: true,
      };
    }
    const font = fontOf(r.text, size, r.bold);
    c.font = font;
    const arabic = isArabic(r.text);
    const gap = c.measureText(" ").width;
    const parts = r.text.split(/\s+/).filter(Boolean);
    const widths = parts.map((p) => c.measureText(p).width);
    const width = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    let x = arabic ? w / 2 + width / 2 : w / 2 - width / 2;
    const placed = parts.map((text, i) => {
      if (arabic) x -= widths[i];
      const at = x;
      x += arabic ? -gap : widths[i] + gap;
      return { text, x: at };
    });
    return { text: r.text, size, font, arabic, x: (w - width) / 2, base, width, words: placed, hand: r.hand };
  });
  return { lines, k };
}

/** A repeatable cloud for the uneven tone of real ink. */
function inkClouds(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const x = c.getContext("2d")!;
  const d = x.createImageData(48, 48);
  let seed = 20261225;
  for (let i = 0; i < 48 * 48; i++) {
    const n = seed / 4294967296;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    // a little lighter where the ink is thin, a little darker where it gathered
    d.data.set(n > 0.5 ? [255, 214, 170, (n - 0.5) * 110] : [0, 0, 0, (0.5 - n) * 200], i * 4);
  }
  x.putImageData(d, 0, 0);
  return c;
}

/** One line in ink: the finished line, and what is needed to write it little by little. */
interface Inked {
  line: Line;
  /** Place of the pictures on the card, in px. */
  left: number;
  top: number;
  w: number;
  h: number;
  ink: HTMLCanvasElement;
  written?: Written & { q: number };
  mask?: { c: HTMLCanvasElement; x: CanvasRenderingContext2D; d: ImageData; done: number };
}

function drawInk(line: Line, k: number, colour: string, clouds: HTMLCanvasElement): Inked {
  const side = line.size * (line.arabic ? 0.5 : 0.85);
  const up = line.size * (line.arabic ? 1.15 : 1.05);
  const down = line.size * (line.arabic ? 0.95 : 0.65);
  const [left, top] = [line.x - side, line.base - up];
  const [w, h] = [line.width + 2 * side, up + down];
  const ink = document.createElement("canvas");
  ink.width = Math.ceil(w * k);
  ink.height = Math.ceil(h * k);
  const x = ink.getContext("2d")!;
  x.scale(k, k);
  x.translate(-left, -top);
  paint(x, line, colour);
  x.globalCompositeOperation = "source-atop";
  x.imageSmoothingQuality = "high";
  x.globalAlpha = 0.6;
  for (let i = 0; i * 190 < w; i++) x.drawImage(clouds, left + i * 190, top, 190, 190);
  x.globalAlpha = 1;
  return { line, left, top, w, h, ink };
}

function paint(x: CanvasRenderingContext2D, line: Line, colour: string) {
  x.fillStyle = colour;
  x.strokeStyle = colour;
  x.lineCap = "round";
  if (line.swash) {
    swash(x, line.x + line.width / 2, line.base, line.width);
    return;
  }
  x.font = line.font;
  x.textBaseline = "alphabetic";
  x.textAlign = "left";
  x.direction = line.arabic ? "rtl" : "ltr";
  // a script has hairlines thinner than a real nib leaves: the ink spreads a little in the paper
  x.lineJoin = "round";
  x.lineWidth = line.arabic ? 0 : Math.max(0.35, line.size * 0.011);
  for (const word of line.words) {
    x.fillText(word.text, word.x, line.base);
    if (!line.arabic) x.strokeText(word.text, word.x, line.base);
  }
}

/** Finds how the line is written (penmanship.ts): letters one by one in French, joined words in Arabic. */
function trace(it: Inked) {
  const { line } = it;
  // enough pixels for the hairlines of a script, whatever the size of the line
  const q = line.swash ? 3 : clamp(92 / line.size, 1.3, 4);
  const [W, H] = [Math.ceil(it.w * q), Math.ceil(it.h * q)];
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.scale(q, q);
  x.translate(-it.left, -it.top);
  const glyphs: Glyph[] = [];
  const take = (from: number, to: number, way: 1 | -1, draw: () => void) => {
    x.clearRect(it.left, it.top, it.w, it.h);
    draw();
    const gx = clamp(Math.floor((from - it.left) * q), 0, W - 1);
    const gw = clamp(Math.ceil((to - it.left) * q), gx + 1, W) - gx;
    const d = x.getImageData(gx, 0, gw, H).data;
    const a = new Uint8Array(gw * H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    glyphs.push({ x: gx, y: 0, w: gw, h: H, a, way });
  };
  if (line.swash) take(it.left, it.left + it.w, 1, () => paint(x, line, "#000"));
  else {
    paint(x, { ...line, words: [] }, "#000");
    for (const word of line.words) {
      const width = x.measureText(word.text).width;
      const joined = isArabic(word.text);
      const letters = joined ? [word.text] : [...word.text];
      let before = "";
      for (const letter of letters) {
        before += letter;
        const own = x.measureText(letter).width;
        const at = joined ? word.x : word.x + x.measureText(before).width - own;
        const spill = line.size * (joined ? 0.45 : 0.8);
        take(at - spill, at + (joined ? width : own) + spill, joined ? -1 : 1, () => x.fillText(letter, at, line.base));
      }
    }
  }
  it.written = { ...write(glyphs, W, H), q };
  const m = document.createElement("canvas");
  m.width = W;
  m.height = H;
  const mx = m.getContext("2d")!;
  it.mask = { c: m, x: mx, d: mx.createImageData(W, H), done: 0 };
}

/** Lets the ink of a line appear up to moment `t`. */
function reveal(it: Inked, t: number) {
  const { written, mask } = it;
  if (!written || !mask) return;
  const { order, when } = written;
  const W = mask.c.width;
  if (mask.done && when[mask.done - 1] > t) {
    // the opening is played again
    mask.d.data.fill(0);
    mask.x.putImageData(mask.d, 0, 0);
    mask.done = 0;
  }
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
  let n = mask.done;
  for (; n < order.length && when[n] <= t; n++) {
    const i = order[n];
    mask.d.data[i * 4 + 3] = 255;
    const x = i % W;
    const y = (i / W) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (n > mask.done) mask.x.putImageData(mask.d, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  mask.done = n;
}

/* ---------- the scene ---------- */

/** Milliseconds: the pen leaves its place, dips, starts to write; then from the last stroke to its place and the end. */
const START = { lift: 750, dip: 1500, write: 2450 };
const AWAY = 1500;
/** The names are written in this time, whatever their length (the gate waits 15 s at most). */
const WRITING = [6800, 8200];
/** Even a single letter takes a moment. */
const LEAST = 650;
/** From one line to the next, and from the last name to the flourish, while the small lines under it come up. */
const PAUSE = 480;
const LAST_PAUSE = 950;
/** Where the pen lies in the hand, as a part of its length from the nib. */
const GRIP = 0.86;
/** The movement of the hand is worked out every STEP ms. */
const STEP = 10;

interface Scene {
  draw: (t: number) => void;
  /** When the pen leaves the sheet, when the opening is over. */
  written: number;
  end: number;
}

interface Pictures {
  paper: HTMLImageElement;
  pen: Sprite;
  well: HTMLImageElement;
  sprig: Sprite;
}

let shelf: { key: string; got: Promise<Pictures> } | undefined;
/** The pictures are fetched once for the opening and the page. */
function pictures(pen: "quill" | "reed"): Promise<Pictures> {
  if (shelf?.key !== pen) {
    const got = Promise.all([
      load(`${ART}/paper.webp`),
      load(`${ART}/${PENS[pen].src}.webp`),
      load(`${ART}/inkwell.webp`),
      load(`/signature/flora/ph-jasmine.webp`),
    ]).then(([paper, p, well, sprig]) => ({ paper, pen: sprite(p), well, sprig: sprite(sprig) }));
    shelf = { key: pen, got };
    got.catch(() => (shelf = undefined));
  }
  return shelf.got;
}

/**
 * Everything on the sheet: paper, jasmine, inkwell, ink and pen. `vw` x `vh` is the canvas, `w` the width of the card in
 * its middle. With `live` the lines can be written little by little; without it the scene is only drawn finished.
 */
async function makeScene(
  canvas: HTMLCanvasElement,
  words: PenWords,
  fonts: { fr: string; ar: string },
  live: boolean,
  gone: () => boolean,
): Promise<Scene | null> {
  const kind = words.arabic ? "reed" : "quill";
  const pics = await pictures(kind);
  const all = [words.lead, words.nameA, words.nameB, words.and, words.event, words.date ?? ""].join(" ");
  // the first family only: next/font's stand-in after it is a local face that a phone may not have
  const face = (family: string) => family.split(",")[0];
  await Promise.allSettled([
    document.fonts.load(`400 40px ${face(fonts.fr)}`, all),
    document.fonts.load(`400 40px ${face(fonts.ar)}`, all),
    document.fonts.load(`700 40px ${face(fonts.ar)}`, all),
  ]);
  if (gone()) return null;
  const x = canvas.getContext("2d");
  if (!x) return null;
  const [vw, vh] = [canvas.clientWidth, canvas.clientHeight];
  if (!vw || !vh) return null;
  const dpr = Math.min(live ? 2 : 3, window.devicePixelRatio || 1, Math.sqrt(4e6 / (vw * vh)));
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const w = Math.min(vw, 480);
  const h = Math.max(vh, 620);
  const { lines, k } = layout(words, w, h, fonts);
  const clouds = inkClouds();
  const inked = lines.map((l) => drawInk(l, live ? Math.min(3.2, dpr * 1.6) : dpr, words.ink, clouds));
  if (live)
    for (const it of inked) {
      if (!it.line.hand) continue;
      trace(it);
      // a breath between two lines, so that the tap is answered meanwhile
      await new Promise((r) => setTimeout(r, 0));
      if (gone()) return null;
    }
  const paper = x.createPattern(pics.paper, "repeat")!;

  // --- where things are
  const pen = PENS[kind];
  const size = pen.size * k;
  const well: Pt = [78 * k, h - 104 * k];
  const wellSize = 208 * k;
  /** Middle of the ink in the picture of the well: a little above the middle. */
  const inkAt: Pt = [well[0], well[1] - wellSize * 0.036];
  const rest: Pt = [152 * k, h - 52 * k];

  // --- when each line is written, at the pace of a hand
  const own = inked.filter((it) => it.line.hand);
  const paces = live
    ? own.map((it) => pace(it.written!, it.line.size * it.written!.q * (it.line.swash ? 2.4 : 1)))
    : [];
  const spans: { from: number; to: number }[] = [];
  let written = START.write;
  if (live) {
    // a big hand does not write slower than a small one: strokes count, not px
    const natural = paces.reduce((a, q) => a + Math.max(q.total, LEAST), 0);
    const rate = clamp(natural, WRITING[0], WRITING[1]) / Math.max(1, natural);
    paces.forEach((q, i) => {
      if (i) written += i === own.length - 1 ? LAST_PAUSE : PAUSE;
      spans.push({ from: written, to: written + Math.max(q.total, LEAST) * rate });
      written += Math.max(q.total, LEAST) * rate;
    });
  }
  const T = { ...START, written, back: written + AWAY, end: written + AWAY + 300 };
  /** How far the ink of a written line is at `t`. */
  const inLine = (i: number, t: number) => {
    const { from, to } = spans[i];
    return paces[i].at(clamp((t - from) / Math.max(1, to - from)) * paces[i].total);
  };
  /** The small lines come up in the way one reads: the first while the pen dips, the others after the last name. */
  const comeUp = (it: Inked, t: number) => {
    const names = own.length > 1 ? spans[own.length - 2].to : T.write;
    const first = inked.indexOf(it) < inked.indexOf(own[0]);
    const rest = inked.filter((o) => !o.line.hand && inked.indexOf(o) > inked.indexOf(own[0]));
    const from = first ? T.dip + 250 : names - 150 + rest.indexOf(it) * 420;
    return clamp((t - from) / 1150);
  };

  /**
   * The hand while it writes. The nib is always on the ink it lays. The fingers move it, the arm only goes along the
   * line: the pen turns about the place where it lies in the hand, which follows the arm, so its top stays calm.
   */
  const track = (() => {
    if (!live) return null;
    const n = Math.ceil((T.written - T.write) / STEP) + 1;
    const [nx, ny, up, look] = Array.from({ length: 4 }, () => new Float32Array(n));
    const at = (i: number, t: number) => {
      const it = own[i];
      const { path, q } = it.written!;
      if (!path.length) return { p: [it.line.x, it.line.base] as Pt, up: 0 };
      const m = inLine(i, t);
      const a = penAt(path, m);
      return { p: [it.left + a.x / q, it.top + a.y / q] as Pt, up: paces[i].up(m) / q };
    };
    const middle = (i: number) => own[i].line.base - own[i].line.size * 0.2;
    let i = 0;
    for (let j = 0; j < n; j++) {
      const t = Math.min(T.write + j * STEP, T.written);
      while (i < spans.length - 1 && t >= spans[i + 1].from) i++;
      if (t <= spans[i].to || i === spans.length - 1) {
        const a = at(i, t);
        [nx[j], ny[j], up[j], look[j]] = [a.p[0], a.p[1], a.up, middle(i)];
      } else {
        // over to the next line
        const p = (t - spans[i].to) / (spans[i + 1].from - spans[i].to);
        const e = glide(p);
        const [a, b] = [at(i, spans[i].to).p, at(i + 1, spans[i + 1].from).p];
        [nx[j], ny[j]] = mixPt(a, b, e);
        up[j] = 14 * k * Math.sin(e * Math.PI);
        look[j] = mix(middle(i), middle(i + 1), e);
      }
    }
    return {
      x: smooth(nx, 18),
      y: smooth(ny, 18),
      up: smooth(up, 45),
      armX: smooth(nx, 270),
      armY: smooth(ny, 270),
      look: smooth(look, 520),
    };
  })();
  const read = (a: Float32Array, t: number) => {
    const j = clamp((t - T.write) / STEP, 0, a.length - 1);
    const lo = Math.min(Math.floor(j), a.length - 2);
    return mix(a[lo], a[lo + 1], j - lo);
  };

  interface Hand {
    tip: Pt;
    angle: number;
    up: number;
    /** Length of the nib under the ink. */
    under: number;
    /** Length one sees: shorter when the pen stands up in the hand. */
    long: number;
  }
  const laid: Hand = { tip: rest, angle: pen.rest, up: 0, under: 0, long: 1 };
  const blend = (a: Hand, b: Hand, t: number, arc: number): Hand => {
    const e = ease(t);
    const p = mixPt(a.tip, b.tip, e);
    return {
      tip: [p[0], p[1] - Math.sin(e * Math.PI) * arc],
      angle: mix(a.angle, b.angle, e),
      up: mix(a.up, b.up, e) + Math.sin(e * Math.PI) * 26,
      under: 0,
      long: mix(a.long, b.long, e),
    };
  };
  const hand = (t: number): Hand => {
    if (t <= 0 || !live) return laid;
    const hold = pen.hold;
    const over: Hand = { tip: [inkAt[0] + 3 * k, inkAt[1] + 2 * k], angle: hold - 0.12, up: 12, under: 0, long: 1 };
    if (t < T.lift) return blend(laid, over, t / T.lift, 34 * k);
    if (t < T.dip) {
      // down into the ink, a short wait, and out
      const p = (t - T.lift) / (T.dip - T.lift);
      const deep = ease(p / 0.35) * (1 - ease((p - 0.6) / 0.4));
      return {
        ...over,
        up: 12 * (1 - deep),
        under: 26 * k * deep,
      };
    }
    const wrote = (tt: number): Hand => {
      const tip: Pt = [read(track!.x, tt), read(track!.y, tt)];
      const arm: Pt = [read(track!.armX, tt), read(track!.armY, tt)];
      const held = hold + ((arm[0] - w / 2) / w) * 0.16;
      const grip: Pt = [arm[0] + Math.cos(held) * size * GRIP, arm[1] + Math.sin(held) * size * GRIP];
      const [gx, gy] = [grip[0] - tip[0], grip[1] - tip[1]];
      return {
        tip,
        angle: Math.atan2(gy, gx),
        up: read(track!.up, tt),
        under: 0,
        // towards the hand and away from it, the fingers tilt the pen instead of pushing all of it
        long: clamp(Math.hypot(gx, gy) / (size * GRIP), 0.86, 1.14),
      };
    };
    if (t < T.write) return blend(over, wrote(T.write), (t - T.dip) / (T.write - T.dip), 30 * k);
    if (t <= T.written) return wrote(t);
    return blend(wrote(T.written), laid, (t - T.written) / (T.back - T.written), 20 * k);
  };

  const drawPen = (g: Hand, shadow: boolean) => {
    const f = (size * g.long) / pen.len;
    const { img, shade } = pics.pen;
    x.save();
    x.translate(g.tip[0], g.tip[1] - g.up);
    if (shadow) x.translate(g.up * 0.75 + 1.5 * k, g.up * 1.5 + 2.5 * k);
    // the nib touches, the other end is in the air: the shadow opens from the nib
    const lying = g === laid ? 1 : 0;
    x.rotate(g.angle + (shadow ? (lying ? 0.012 : 0.13) : 0));
    x.scale(f, f);
    x.translate(-pen.tip[0], -pen.tip[1]);
    if (shadow) {
      const j = 10;
      x.globalAlpha = lying ? 0.34 : 0.2;
      x.imageSmoothingQuality = "high";
      x.drawImage(shade, -2 * j, -2 * j, shade.width * j, shade.height * j);
    } else {
      const cut = pen.tip[0] + g.under / f;
      const from = g.under > 0 ? cut : 0;
      x.translate(g.under > 0 ? -g.under / f : 0, 0);
      x.drawImage(
        img,
        from,
        0,
        img.naturalWidth - from,
        img.naturalHeight,
        from,
        0,
        img.naturalWidth - from,
        img.naturalHeight,
      );
    }
    x.restore();
  };
  const drawSprig = (cx: number, cy: number, width: number, turn: number, flip: boolean) => {
    const { img, shade } = pics.sprig;
    const f = width / img.naturalWidth;
    const lay = (dx: number, dy: number, shadow: boolean) => {
      x.save();
      x.translate(cx + dx, cy + dy);
      x.rotate(turn);
      x.scale(flip ? -f : f, f);
      x.translate(-img.naturalWidth / 2, -img.naturalHeight / 2);
      if (shadow) {
        x.globalAlpha = 0.3;
        x.drawImage(shade, -20, -20, shade.width * 10, shade.height * 10);
      } else x.drawImage(img, 0, 0);
      x.restore();
    };
    lay(3.5 * k, 5.5 * k, true);
    lay(0, 0, false);
  };

  const scratch = document.createElement("canvas");
  const sx = scratch.getContext("2d")!;

  /** Camera on the pen: near the well, then along the lines, then the whole card. */
  const camera = (t: number): { c: Pt; z: number } => {
    const whole = { c: [w / 2, vh / 2] as Pt, z: 1 };
    if (!live || t >= T.back) return whole;
    const near = clamp((Math.min(vw, w) - 26) / Math.max(...lines.map((l) => l.width)), 1, 1.4);
    const start = { c: [w * 0.47, h - 176 * k] as Pt, z: 1.1 };
    if (t <= 0) return start;
    // on the ink while the pen dips
    const dip = { c: [mix(inkAt[0], w / 2, 0.45), inkAt[1] - 46 * k] as Pt, z: near * 1.12 };
    const a = ease(t / (T.lift + 250));
    let c = mixPt(start.c, dip.c, a);
    let z = mix(start.z, dip.z, a);
    // then down the card with the lines: the widest one fits, so the picture never goes sideways
    const follow: Pt = [w / 2, read(track!.look, t)];
    const b = ease((t - T.dip + 120) / (T.write - T.dip + 250));
    c = mixPt(c, follow, b);
    z = mix(z, near, b);
    // from the date on, back to the whole card
    const away = clamp((t - T.written + 1500) / (T.back - T.written + 1500));
    const e = away < 0.5 ? 4 * away ** 3 : 1 - (2 - 2 * away) ** 3 / 2;
    return { c: mixPt(c, whole.c, e), z: Math.exp(mix(Math.log(z), 0, e)) };
  };

  const draw = (t: number) => {
    const { c, z } = camera(t);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.translate(vw / 2, vh / 2);
    x.scale(z, z);
    x.translate(-c[0], -c[1]);
    x.globalAlpha = 1;
    x.imageSmoothingQuality = "high";
    // --- the sheet
    const [rw, rh] = [vw / z + 4, vh / z + 4];
    const [l, u] = [c[0] - rw / 2, c[1] - rh / 2];
    const tile = TILE / pics.paper.naturalWidth;
    x.save();
    x.scale(tile, tile);
    x.fillStyle = paper;
    x.fillRect(l / tile, u / tile, rw / tile, rh / tile);
    x.restore();
    // --- jasmine in two corners, away from the words
    drawSprig(w - 16 * k, 18 * k, 148 * k, -2.5, false);
    drawSprig(8 * k, h - 14 * k, 150 * k, 0.5, true);
    // --- the inkwell
    x.drawImage(pics.well, well[0] - wellSize / 2, well[1] - wellSize / 2, wellSize, wellSize);
    // the well holds the ink of the palette; a black one keeps its reflections
    x.save();
    x.globalAlpha = 0.42;
    x.fillStyle = words.ink;
    x.beginPath();
    x.ellipse(inkAt[0], inkAt[1], wellSize * 0.128, wellSize * 0.116, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();

    // --- the ink
    inked.forEach((it) => {
      const i = own.indexOf(it);
      const whole = () => x.drawImage(it.ink, it.left, it.top, it.w, it.h);
      const through = () => {
        if (scratch.width !== it.ink.width || scratch.height !== it.ink.height) {
          scratch.width = it.ink.width;
          scratch.height = it.ink.height;
        }
        sx.globalCompositeOperation = "source-over";
        sx.clearRect(0, 0, scratch.width, scratch.height);
        sx.imageSmoothingQuality = "high";
      };
      const lay = () => {
        sx.globalCompositeOperation = "source-in";
        sx.drawImage(it.ink, 0, 0);
        x.drawImage(scratch, it.left, it.top, it.w, it.h);
      };
      if (!live) whole();
      else if (i < 0) {
        const e = comeUp(it, t);
        if (e >= 1) whole();
        else if (e > 0) {
          through();
          const W = scratch.width;
          const edge = W * 0.45;
          const head = ease(e) * (W + edge);
          const g = it.line.arabic ? [W - head + edge, W - head] : [head - edge, head];
          const veil = sx.createLinearGradient(g[0], 0, g[1], 0);
          veil.addColorStop(0, "#000");
          veil.addColorStop(1, "transparent");
          sx.fillStyle = veil;
          sx.fillRect(0, 0, W, scratch.height);
          lay();
        }
      } else if (t >= spans[i].to) {
        reveal(it, Infinity);
        whole();
      } else if (t > spans[i].from) {
        reveal(it, inLine(i, t));
        through();
        sx.drawImage(it.mask!.c, 0, 0, scratch.width, scratch.height);
        lay();
      } else reveal(it, -1);
    });

    // --- the pen
    const g = hand(t >= T.back ? 0 : t);
    drawPen(g, true);
    drawPen(g, false);
    if (!live) light(x, vw, vh, dpr);
  };
  return { draw, written: T.written, end: T.end };
}

/**
 * The light of the window (.penLight), painted on the finished sheet itself: an element over a canvas becomes a layer
 * that takes in all the page below it (75 MB more on an iPhone).
 */
function light(x: CanvasRenderingContext2D, w: number, h: number, dpr: number) {
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const a = (155 * Math.PI) / 180;
  const reach = (w * Math.sin(a) - h * Math.cos(a)) / 2;
  const [dx, dy] = [Math.sin(a) * reach, -Math.cos(a) * reach];
  const shade = x.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
  shade.addColorStop(0.52, "rgb(112 74 30 / 0)");
  shade.addColorStop(1, "rgb(112 74 30 / 0.15)");
  x.fillStyle = shade;
  x.fillRect(0, 0, w, h);
  x.translate(w * 0.18, h * 0.06);
  x.scale(w * 0.9, h * 0.55);
  const glow = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, "rgb(255 252 240 / 0.1)");
  glow.addColorStop(0.7, "rgb(255 252 240 / 0)");
  x.fillStyle = glow;
  x.fillRect(-1, -1, 2, 3);
}

/** Rounds off a movement: each moment becomes the mean of those around it, `wide` ms on each side, twice. */
function smooth(a: Float32Array, wide: number): Float32Array {
  let from = a;
  for (let pass = 0; pass < 2; pass++) {
    const sum = new Float64Array(from.length + 1);
    from.forEach((v, j) => (sum[j + 1] = sum[j] + v));
    // the first and the last moment go on, so that the hand sets off and stops where the ink does
    const upTo = (j: number) =>
      j < 0 ? j * from[0] : j > from.length ? sum[from.length] + (j - from.length) * from[from.length - 1] : sum[j];
    const area = (j: number) => {
      const lo = Math.floor(j);
      return mix(upTo(lo), upTo(lo + 1), j - lo);
    };
    const r = wide / STEP + 0.5;
    from = from.map((_, j) => (area(j + 0.5 + r) - area(j + 0.5 - r)) / (2 * r));
  }
  return from;
}

/** Families of the two scripts as the browser names them (next/font renames the faces). */
function fontsOf(el: HTMLElement): { fr: string; ar: string } {
  const read = (name: string) => {
    const probe = document.createElement("span");
    probe.style.fontFamily = `var(${name})`;
    el.appendChild(probe);
    const family = getComputedStyle(probe).fontFamily;
    probe.remove();
    return family;
  };
  return { fr: read("--sg-fr-display"), ar: read("--sg-ar-display") };
}

/**
 * À la plume (SG44, Dec 25 2026, Mohamed: "a traditional pen writing the invitation"): a goose quill for French, a reed
 * qalam for Arabic, a crystal inkwell and a sprig of jasmine on cotton paper. On the tap the pen leaves its place, dips
 * into the ink and writes the names by hand, stroke after stroke (penmanship.ts), then the flourish; the small lines come
 * up by themselves, as a hand would need half a minute for them. The camera goes down with the lines,
 * then steps back to the finished sheet, which is the first screen of the page. The words are the host's own.
 */
export function Pen({ words, playing, onEnd }: { words: PenWords; playing: boolean; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const busy = useRef(false);
  const key = JSON.stringify(words);

  useEffect(() => {
    let gone = false;
    let round = 0;
    const make = () => {
      const c = canvas.current;
      if (!c || busy.current) return;
      const mine = ++round;
      void makeScene(c, JSON.parse(key) as PenWords, fontsOf(c.parentElement!), true, () => gone || mine !== round)
        .then((made) => {
          if (!made || gone || mine !== round) return;
          scene.current = made;
          if (!busy.current) made.draw(0);
        })
        .catch(() => {});
    };
    make();
    // phones hide and show their bars, which only changes the height a little: wait until it settles
    let wait = 0;
    const later = () => {
      window.clearTimeout(wait);
      wait = window.setTimeout(make, 200);
    };
    window.addEventListener("resize", later);
    return () => {
      gone = true;
      scene.current = null;
      window.clearTimeout(wait);
      window.removeEventListener("resize", later);
    };
  }, [key]);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(onEnd, 50);
      return () => window.clearTimeout(id);
    }
    let raf = 0;
    let start = 0;
    const frame = () => {
      const now = performance.now();
      // the clock starts when the sheet is ready, so nothing is skipped on a slow connection
      if (!start && scene.current) {
        start = now;
        busy.current = true;
        // "Passer l'animation" goes before the camera is back
        canvas.current
          ?.closest<HTMLElement>("[data-kind]")
          ?.style.setProperty("--pen-away", `${Math.round(scene.current.written - 700)}ms`);
      }
      const t = start ? now - start : 0;
      scene.current?.draw(t);
      if (t < (scene.current?.end ?? Infinity)) raf = requestAnimationFrame(frame);
      else onEnd();
    };
    raf = requestAnimationFrame(frame);
    return () => {
      busy.current = false;
      cancelAnimationFrame(raf);
    };
  }, [playing, onEnd]);

  return (
    <div className={s.penStage} aria-hidden>
      <canvas ref={canvas} className={s.penCanvas} />
      <span className={s.penLight} />
    </div>
  );
}

/** The finished sheet, the first screen of the page (the opening ends on it). */
export function PenScene({ words }: { words: PenWords }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(words);
  const spoken = useMemo(
    () =>
      [words.lead, [words.nameA, words.nameB].filter(Boolean).join(` ${words.and} `), words.event, words.date]
        .filter(Boolean)
        .join(", "),
    [words],
  );
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let round = 0;
    let size = "";
    const paintAll = () => {
      const now = `${c.clientWidth}x${c.clientHeight}`;
      if (!c.clientWidth || now === size) return;
      size = now;
      const mine = ++round;
      void makeScene(c, JSON.parse(key) as PenWords, fontsOf(c.parentElement!), false, () => gone || mine !== round)
        .then((made) => made?.draw(Infinity))
        .catch(() => {});
    };
    // the page under the opening has no size until it loads (data-cold): draw when it gets one
    const seen = new ResizeObserver(paintAll);
    seen.observe(c);
    return () => {
      gone = true;
      seen.disconnect();
    };
  }, [key]);
  return (
    <div className={s.penScene}>
      <canvas ref={canvas} className={s.penCanvas} role="img" aria-label={spoken} />
    </div>
  );
}
