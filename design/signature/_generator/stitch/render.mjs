/**
 * Embroidered ornaments of Point de coeur (SG43), sewn by the same code as the live date (stitch.ts):
 *   node design/signature/_generator/stitch/render.mjs      (needs Playwright and esbuild; cloth.py makes the cloth)
 * -> public/signature/stitch/{wreath,corner,village,star,seam}.webp, transparent, three times their size on the card,
 * and design/signature/stitch/{corner,village}.webp, twice as large, for the printed gift card (paper_cards.py).
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(root);
const { chromium } = require(process.env.PLAYWRIGHT ?? "playwright");
const esbuild = require("esbuild");
const code = esbuild.buildSync({
  entryPoints: [`${root}src/components/invitation/signature/stitch.ts`],
  bundle: true,
  format: "iife",
  globalName: "S",
  write: false,
}).outputFiles[0].text;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: code });
const draw = (K) => {
  const { flatten, satinFill, backStitch, satinLine, tatami, drawStitch, drawStitchShadow, heartShape, GOLD, BURGUNDY } = S;
  const SEA = ["#1F3A4A", "#4B7387", "#86AABA", "#DCEBF0"];

  /** Shadows on a coarse layer (enlarging it blurs them), then the stitches. */
  function sew(w, h, sets, shadow = 0.42) {
    const c = Object.assign(document.createElement("canvas"), { width: w * K, height: h * K });
    const x = c.getContext("2d");
    const soft = Object.assign(document.createElement("canvas"), { width: Math.ceil(w * 1.5), height: Math.ceil(h * 1.5) });
    const sx = soft.getContext("2d");
    sx.scale(1.5, 1.5);
    for (const [stitches] of sets) stitches.forEach((s) => drawStitchShadow(sx, s));
    x.globalAlpha = shadow;
    x.imageSmoothingQuality = "high";
    x.drawImage(soft, 0, 0, (soft.width / 1.5) * K, (soft.height / 1.5) * K);
    x.globalAlpha = 1;
    x.scale(K, K);
    let n = 0;
    for (const [stitches, thread] of sets) stitches.forEach((s) => drawStitch(x, s, thread, n++));
    return c.toDataURL("image/png");
  }
  const turn = (pts, a, ox, oy) => pts.map(([x, y]) => [ox + x * Math.cos(a) - y * Math.sin(a), oy + x * Math.sin(a) + y * Math.cos(a)]);

  /** A leaf in fishbone stitch: two halves whose stitches slope to the vein. */
  function leaf(x, y, angle, l, w) {
    const upper = flatten(`M0 0 C${l * 0.25} ${-w} ${l * 0.7} ${-w * 0.9} ${l} 0 Z`)[0];
    const lower = upper.map(([a, b]) => [a, -b]);
    const deg = (angle * 180) / Math.PI;
    return [
      ...satinFill(turn(upper, angle, x, y), deg - 52, 0.44, 0.6),
      ...satinFill(turn(lower, angle, x, y), deg + 52, 0.44, 0.6),
    ];
  }

  /* laurel wreath, open at the top, tied with a small burgundy knot */
  const R = 46;
  const C = 60;
  const wreath = [];
  const berries = [];
  for (const side of [-1, 1]) {
    const at = (t) => [C + side * Math.sin(t) * R, C + Math.cos(t) * R];
    const stem = Array.from({ length: 60 }, (_, i) => at(0.1 + (i / 59) * 2.62));
    wreath.push(...satinLine(stem, 1.5, 1.5));
    for (let i = 0; i < 12; i++) {
      const t = 0.24 + i * 0.212;
      const [x, y] = at(t);
      // direction of growth along the stem
      const grow = Math.atan2(-Math.sin(t), side * Math.cos(t));
      const l = 14.5 - i * 0.42;
      wreath.push(...leaf(x, y, grow - side * 0.62, l, 3.3), ...leaf(x, y, grow + side * 0.62, l * 0.86, 3));
      if (i % 3 === 1) {
        const o = grow - side * 1.25;
        const [bx, by] = [x + Math.cos(o) * 7, y + Math.sin(o) * 7];
        const ring = Array.from({ length: 18 }, (_, k) => [bx + Math.cos(k * 0.349) * 1.5, by + Math.sin(k * 0.349) * 1.5]);
        berries.push(...satinFill(ring, 30, 0.44));
      }
    }
    wreath.push(...leaf(...at(2.72), Math.atan2(-Math.sin(2.72), side * Math.cos(2.72)), 11, 2.8));
  }
  const knot = [...tatami(heartShape(C, C + R + 1, 5.4), -18, 0.44, 2.4), ...satinLine(heartShape(C, C + R + 1, 5.2), 1.3, 1.3)];

  /* corner: two sprays that follow the border from a small heart */
  const corner = [];
  const cornerHeart = satinFill(heartShape(0, 0, 4.6).map(([x, y]) => turn([[x, y]], -Math.PI / 4, 15, 15)[0]), 20, 0.6);
  for (const flip of [0, 1]) {
    const m = (pts) => (flip ? pts.map(([x, y]) => [y, x]) : pts);
    const vine = flatten("M20 13 C30 6 40 20 51 12 C58 7 64 9 66 13 C67 17 61 18 60.5 14.5")[0];
    corner.push(...satinLine(m(vine), 1.5, 1.5));
    for (const [x, y, a, l] of [
      [27, 10.6, -0.95, 9],
      [31, 11.6, 0.95, 9.5],
      [39, 15, -0.75, 9.5],
      [44, 15, 1, 8.5],
      [51, 12, -0.95, 8],
      [55, 10, 0.7, 7],
    ]) {
      const angle = flip ? Math.PI / 2 - a : a;
      const [px, py] = flip ? [y, x] : [x, y];
      corner.push(...leaf(px, py, angle, l, 2.2));
    }
  }

  /* eight-pointed star between two threads */
  const star = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 ? 3.7 : 6;
    star.push({ a: [80 + Math.cos(a) * 0.7, 8 + Math.sin(a) * 0.7], b: [80 + Math.cos(a) * r, 8 + Math.sin(a) * r], w: 1.25, dome: 0.6 });
  }
  for (const side of [-1, 1]) {
    star.push(...satinLine([[80 + side * 12, 8], [80 + side * 72, 8]], 1.7, 1.7));
    const t = 80 + side * 75.5;
    star.push(...satinFill([[t - 2, 8], [t, 6], [t + 2, 8], [t, 10]], 90, 0.6));
  }

  /* Sidi Bou Said, our own drawing: the hill, its white houses, the mosque, the studded door, the sea and Bou Kornine */
  const line = (d, len = 2.9, w = 0.92) => flatten(d).flatMap((l) => backStitch(l, len, w));
  const arch = (x, base, w, h) => `M${x} ${base} L${x} ${base - h + w / 2} C${x} ${base - h - w * 0.17} ${x + w} ${base - h - w * 0.17} ${x + w} ${base - h + w / 2} L${x + w} ${base}`;
  const win = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  const V = [];
  const thin = [];
  const door = [];
  const sea = [];
  const pink = [];
  const L = (d) => V.push(...flatten(d).flatMap((l) => l.slice(1).length > 20 ? satinLine(l, 1.5, 1.5) : l.slice(1).flatMap((q, i) => satinLine([l[i], q], 1.5, 1.5))));
  const T = (d) => thin.push(...line(d, 1.5, 0.66));
  // ground
  L("M4 128 L336 128");
  // left: terraces climbing the hill
  L("M8 128 L8 98 L40 98 L40 128 M6 98 L42 98 M14 98 L14 80 L46 80 L46 98 M12 80 L48 80 M46 98 L40 98");
  T(arch(18, 128, 10, 18)); T(win(23, 86, 6, 8)); T(win(35, 86, 6, 8)); T("M26 86 L26 94 M38 86 L38 94 M32 106 L36 106 L36 112 L32 112 Z");
  // dome house
  L("M46 128 L46 88 L84 88 L84 128 M44 88 L86 88 M50 88 C50 66 80 66 80 88 M65 71.6 L65 65");
  T(win(52, 96, 8, 11)); T("M56 96 L56 107 M52 101.5 L60 101.5"); T("M50 111 L62 111");
  // mosque: square tower, gallery, lantern
  L("M84 88 L84 40 L104 40 L104 82 M81 40 L107 40 M81 36 L107 36 L107 40 M81 36 L81 40 M88 36 L88 24 L100 24 L100 36 M86 24 L102 24 M88 24 C88 15 100 15 100 24 M94 17 L94 9");
  T(arch(90, 60, 8, 14)); T("M84 66 L104 66 M84 70 L104 70"); T(arch(91.5, 34, 5, 7));
  T("M92.4 7.6 C92.2 4.6 96 4.4 96 7.2 C95 6 93.4 6.4 92.4 7.6");
  // big house in the middle, with the studded door and the wooden balcony
  L("M84 128 L84 82 L160 82 L160 128 M81 82 L163 82 M81 78 L163 78 L163 82 M81 78 L81 82");
  L(`${arch(100, 128, 26, 36)}`);
  door.push(...line(`${arch(103.5, 128, 19, 30)} M113 128 L113 98.5`, 2.4, 0.85));
  for (const [x, y] of [[107, 106], [107, 113], [107, 120], [110, 109.5], [110, 116.5], [119, 106], [119, 113], [119, 120], [116, 109.5], [116, 116.5]])
    door.push({ a: [x - 0.55, y], b: [x + 0.55, y], w: 1.1, dome: 0.5 });
  L("M136 90 L154 90 L154 110 L136 110 Z M134 110 L156 110 M138 110 L141 115 M152 110 L149 115 M134 90 L145 85.6 L156 90");
  door.push(...line("M140.5 91.5 L140.5 108.5 M145 91.5 L145 108.5 M149.5 91.5 L149.5 108.5 M137.5 97 L152.5 97 M137.5 103 L152.5 103", 2, 0.6));
  T(win(89, 90, 6, 9));
  // stairs of the street, going up between the walls
  L("M160 128 L160 124 L166 124 L166 120 L172 120 L172 116 L178 116 L178 112 L184 112 L184 108 L190 108");
  T("M166 128 L166 124 M178 128 L178 116 M190 128 L190 108");
  // right: houses going down to the sea, cafe terrace
  L("M190 128 L190 76 L226 76 L226 128 M187 76 L229 76 M196 76 L196 60 L220 60 L220 76 M194 60 L222 60");
  T(arch(200, 74, 7, 11)); T(arch(210, 74, 7, 11)); T(win(196, 84, 8, 11)); T("M200 84 L200 95 M196 89.5 L204 89.5"); T(win(212, 84, 8, 11)); T("M216 84 L216 95 M212 89.5 L220 89.5");
  door.push(...line(arch(201, 128, 13, 23), 2.4, 0.85), ...line("M207.5 128 L207.5 106", 2.4, 0.7));
  L("M226 100 L262 100 L262 128 M226 97 L264 97 M230 97 L230 100 M234 128 L234 111 C234 106 243 106 243 111 L243 128 M249 128 L249 111 C249 106 258 106 258 111 L258 128");
  T("M230 97 L230 90 M238 97 L238 90 M246 97 L246 90 M254 97 L254 90 M262 97 L262 90 M228 90 L264 90");
  // cypress
  T("M184 107 C179 96 180 82 184 70 C188 82 189 96 184 107 M184 104 L184 80");
  T("M270 128 C264 114 265 100 270 88 C275 100 276 114 270 128 M270 124 L270 100");
  // Bou Kornine and the sea
  T("M272 107 C282 100 290 86 296 84 C300 83 302 91 306 91 C310 91 312 82 317 82 C323 82 328 99 337 107");
  sea.push(...line("M278 108 L336 108 M282 114 C286 112 290 116 294 114 C298 112 302 116 306 114 M314 116 C318 114 322 118 326 116 C329 114.6 332 116 334 116 M280 121 C284 119 288 123 292 121 M302 122 C306 120 310 124 314 122 C318 120 322 124 326 122", 2.6, 0.75));
  T("M301 108 L313 108 L310.6 111.4 L303.4 111.4 Z M307 108 L307 94 C312 98 313.4 102 313.4 106 L307 106 M306 97 L301.6 106 L306 106");
  // a gull or two
  T("M240 52 C242.4 49 245 49.4 246 52 C247.4 49.4 250 49.4 252 52 M262 63 C263.8 60.8 265.6 61 266.4 63 C267.4 61 269.4 61 271 63");
  // bougainvillea over the door and on the dome house
  const bloom = (x, y, r) => {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + x;
      pink.push({ a: [x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3], b: [x + Math.cos(a) * r, y + Math.sin(a) * r], w: 1.05, dome: 0.6 });
    }
  };
  T("M163 80 C158 86 160 96 157 101 M163 80 C168 88 167 96 170 103 M163 80 C152 74 140 79 130 74 M130 79 C126 84 128 88 130 92");
  for (const [x, y, r] of [[161, 78, 2.1], [156, 76.4, 1.9], [150, 77.6, 2], [144, 76, 1.8], [138, 77.6, 1.9], [131, 75.4, 1.8], [128.4, 82, 1.7], [130, 88.6, 1.6], [160.6, 85, 2], [158, 91, 1.9], [158, 98, 1.7], [166, 84, 1.9], [167.4, 91, 1.8], [168.6, 98, 1.6], [170.6, 104, 1.4], [165, 76, 1.7]])
    bloom(x, y, r);

  /* the seam of a linen panel: a machine's double topstitching, as a nine-slice (corner 24, sides 12 stitches of 4) */
  const seam = [];
  const P = 96;
  for (const o of [7, 10.6]) {
    const st = (a, b) => seam.push({ a, b, w: 1.15, dome: 0.5 });
    const marks = [o, ...Array.from({ length: 25 }, (_, i) => i * 4).filter((m) => m > o + 2.4 && m < P - o - 2.4), P - o];
    marks.slice(1).forEach((m, i) => {
      const [p, q] = [marks[i] + 0.45, m - 0.45];
      st([p, o], [q, o]); st([p, P - o], [q, P - o]); st([o, p], [o, q]); st([P - o, p], [P - o, q]);
    });
  }

  return {
    wreath: sew(120, 120, [[wreath, GOLD], [berries, BURGUNDY], [knot, BURGUNDY]]),
    corner: sew(74, 74, [[corner, GOLD], [cornerHeart, BURGUNDY]]),
    star: sew(160, 16, [[star, GOLD]]),
    village: sew(340, 134, [[thin, GOLD], [sea, SEA], [V, GOLD], [door, SEA], [pink, BURGUNDY]], 0.34),
    seam: sew(P, P, [[seam, BURGUNDY]], 0.4),
  };
};
const screen = await page.evaluate(draw, 3);
const print = await page.evaluate(draw, 6);
await browser.close();
const sharp = require("sharp");
mkdirSync(`${root}design/signature/stitch`, { recursive: true });
const files = [
  ...Object.entries(screen).map(([name, uri]) => [`public/signature/stitch/${name}.webp`, uri]),
  ...["corner", "village"].map((name) => [`design/signature/stitch/${name}.webp`, print[name]]),
];
for (const [file, uri] of files) {
  writeFileSync(root + file, await sharp(Buffer.from(uri.split(",")[1], "base64")).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toBuffer());
}
