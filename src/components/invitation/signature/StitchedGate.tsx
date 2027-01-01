"use client";

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { BLOCK, drawStitch, drawStitchShadow, drawThread, flatten, GOLD, sewDate, walk, type Stitch } from "./stitch";
import s from "./signature.module.css";

type Pt = [number, number];
const ART = "/signature/stitch";
/** Width of one linen tile on the card, in CSS px (also the background-size of .stcCloth and of the page). */
const TILE = 210;

export interface StitchedWords {
  /** Initials in the wreath. */
  mono: string;
  save: string;
  nameA: string;
  nameB: string;
  and: string;
  tagline: string;
  /** "12.06.2027"; left out when the host hides the date under a foil: a large heart is sewn instead. */
  date?: string;
  /** The date in words, for screen readers. */
  dateLabel?: string;
}

/**
 * Everything sewn on the card but the cloth. `date` is the place of the live figures: an empty box in the opening
 * (the stage's canvas sews there), the finished embroidery on the page.
 */
function Card({
  words,
  boxRef,
  sewn,
}: {
  words: StitchedWords;
  boxRef?: RefObject<HTMLDivElement | null>;
  sewn?: boolean;
}) {
  // short names share one line; longer ones take a line each, sized on the longest
  const total = words.nameA.length + words.nameB.length + 3;
  const oneLine = !words.nameB || total <= 18;
  const letters = oneLine ? total : Math.max(words.nameA.length, words.nameB.length);
  return (
    <div className={s.stcCard}>
      <span className={s.stcBorder} />
      {(["tl", "tr", "bl", "br"] as const).map((c) => (
        // eslint-disable-next-line @next/next/no-img-element -- small embroidered ornament, first screen
        <img key={c} className={s.stcCorner} data-c={c} src={`${ART}/corner.webp`} alt="" />
      ))}
      <div className={s.stcWreath}>
        {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
        <img src={`${ART}/wreath.webp`} alt="" />
        <span className={s.stcMono}>
          <span>{words.mono}</span>
        </span>
      </div>
      <p className={s.stcSave}>{words.save}</p>
      <p className={s.stcNames} data-lines={oneLine ? 1 : 3} style={{ "--n": Math.max(letters, 6) } as CSSProperties}>
        <span className={s.stcSilk}>{words.nameA}</span>
        {words.nameB && (
          <>
            <span className={`${s.stcSilk} ${s.stcAnd}`}>{words.and}</span>
            <span className={s.stcSilk}>{words.nameB}</span>
          </>
        )}
      </p>
      <div ref={boxRef} className={s.stcDate}>
        {sewn && <SewnDate date={words.date} label={words.dateLabel} />}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
      <img className={s.stcStar} src={`${ART}/star.webp`} alt="" />
      <p className={s.stcTagline}>{words.tagline}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
      <img className={s.stcVillage} src={`${ART}/village.webp`} alt="" />
    </div>
  );
}

/** A layer the size of the embroidered block, `k` pixels for one of its units; shadows use a coarse one. */
function shadowLayer(k: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil((BLOCK.w + 2 * PAD) * k);
  c.height = Math.ceil((BLOCK.h + 2 * PAD) * k);
  const x = c.getContext("2d")!;
  x.scale(k, k);
  x.translate(PAD, PAD);
  return { c, x };
}
/** Room around the block, so that no stitch or shadow is cut. */
const PAD = 4;
const SHADOW = 0.42;
const SHADOW_K = 1.4;

/** The finished date and heart, sewn once at the size of the phone's pixels. */
function SewnDate({ date, label }: { date?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let last = 0;
    const paint = () => {
      const width = c.clientWidth;
      if (!width || width === last) return;
      last = width;
      const k = (width / (BLOCK.w + 2 * PAD)) * Math.min(3, window.devicePixelRatio || 1);
      c.width = Math.round((BLOCK.w + 2 * PAD) * k);
      c.height = Math.round((BLOCK.h + 2 * PAD) * k);
      const x = c.getContext("2d");
      if (!x) return;
      const { date: d, heart } = sewDate(date);
      const all = [...d, ...heart];
      const soft = shadowLayer(SHADOW_K);
      all.forEach((st) => drawStitchShadow(soft.x, st));
      x.imageSmoothingQuality = "high";
      x.globalAlpha = SHADOW;
      x.drawImage(soft.c, 0, 0, c.width, c.height);
      x.globalAlpha = 1;
      x.setTransform(k, 0, 0, k, PAD * k, PAD * k);
      all.forEach((st, i) => drawStitch(x, st, GOLD, i));
    };
    // the page under the opening has no size until it loads (data-cold): sew when it gets one
    const seen = new ResizeObserver(paint);
    seen.observe(c);
    return () => seen.disconnect();
  }, [date]);
  return <canvas ref={ref} className={s.stcSewn} role={label ? "img" : undefined} aria-label={label} />;
}

/* ---------- the opening ---------- */

/** Milliseconds: the needle leaves the heart, sews the date, then the heart; the camera steps back; the end. */
const T = { sew: 1150, dateEnd: 5700, heart: 6000, heartEnd: 7250, back: 7000, card: 9700, end: 10300 };
const NEEDLE = 118;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPt = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** The loose thread before the tap: it comes in from the left, lies in the shape of a heart and ends in the needle's
 *  eye, the needle pinned through the heart like an arrow. Block units, around the middle of the heart. */
const LOOSE =
  "M-150 60 C-100 66 -40 60 0 40 C25 27 44 9 44 -13 C44 -31 31 -40 19 -38 C8 -36 3 -30 0 -20 C-3 -30 -8 -36 -19 -38 C-31 -40 -44 -31 -44 -13 C-44 9 -25 27 0 40 C36 58 90 52 90 8 C90 -22 66 -40 38 -27";
const PINNED = { tip: [-49, 37] as Pt, angle: -0.636 };
const HELD = -0.96;
/** Part of the needle under the cloth while it is pinned, from the point, 0..1. */
const UNDER: Pt = [0.34, 0.6];

const bezier = (a: Pt, b: Pt, c: Pt, d: Pt, n = 24): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const u = 1 - t;
    return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]) as Pt;
  });

/** The last `length` of a line, as `n` points. */
function tailOf(line: Pt[], length: number, n: number): Pt[] {
  const pts = [...line];
  let left = length;
  const out: Pt[] = [pts[pts.length - 1]];
  for (let i = pts.length - 1; i > 0 && left > 0; i--) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (l < 1e-4) continue;
    out.push(mixPt(pts[i], pts[i - 1], Math.min(1, left / l)));
    left -= l;
  }
  out.reverse();
  if (out.length < 2) return [out[0], out[0]];
  const total = out.slice(1).reduce((x, p, i) => x + Math.hypot(p[0] - out[i][0], p[1] - out[i][1]), 0);
  return walk(out, Math.max(total / (n - 1), 0.01)).map((w) => w.p);
}

/** Where the needle's point is while it sews: the middle of the stitches around the current one. */
function pathOf(list: Stitch[]): Pt[] {
  const mid = list.map((st): Pt => [(st.a[0] + st.b[0]) / 2, (st.a[1] + st.b[1]) / 2]);
  return mid.map((_, i) => {
    const near = mid.slice(Math.max(0, i - 14), i + 15);
    return [near.reduce((x, p) => x + p[0], 0) / near.length, near.reduce((x, p) => x + p[1], 0) / near.length];
  });
}

/**
 * Point de coeur (SG43, Dec 24 2026, after a save-the-date video Mohamed made): close on cream linen, a gilt needle
 * threaded with gold is pinned through a heart of loose thread. On the tap it comes out and sews the wedding date,
 * stitch by stitch, then a small padded heart; the camera steps back and the whole embroidered card appears, which is
 * also the first screen of the page. About ten seconds on one canvas (linen, stitches, thread, needle), the rest of
 * the card in HTML moved by the same camera. The date is the host's own, so it is really sewn on the phone, not filmed.
 */
export function Stitched({ words, playing, onEnd }: { words: StitchedWords; playing: boolean; onEnd: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /** Draws the opening at a moment (0: closed); set once the pictures are there. */
  const show = useRef<((t: number) => void) | null>(null);

  useEffect(() => {
    let gone = false;
    let cleanup = () => {};
    const c = canvas.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const load = (name: string) => {
      const img = new Image();
      img.src = `${ART}/${name}.webp`;
      return img.decode().then(() => img);
    };
    const { date, heart } = sewDate(words.date);
    const all = [...date, ...heart];
    const path = date.length ? [...pathOf(date), ...pathOf(heart)] : pathOf(heart);
    const loose = flatten(LOOSE)[0];

    void Promise.all([load("linen"), load("linen-s"), load("needle")])
      .then(([fine, far, needle]) => {
        if (gone) return;
        const [near, small] = [x.createPattern(fine, "repeat")!, x.createPattern(far, "repeat")!];
        const measure = () => {
          const gate = stage.current!.parentElement!;
          const [vw, vh] = [gate.clientWidth, gate.clientHeight];
          const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3.6e6 / Math.max(1, vw * vh)));
          c.width = Math.round(vw * dpr);
          c.height = Math.round(vh * dpr);
          const b = box.current!;
          return {
            vw,
            vh,
            dpr,
            w: b.offsetParent!.clientWidth,
            x: b.offsetLeft,
            y: b.offsetTop,
            u: b.offsetWidth / BLOCK.w,
          };
        };
        let g = measure();
        const layer = () => {
          const k = Math.min(7, 3.2 * g.dpr * g.u);
          const body = shadowLayer(k);
          return { k, body, soft: shadowLayer(SHADOW_K), done: 0 };
        };
        let sewn: ReturnType<typeof layer> | null = null;

        /** Stitches finished at t. */
        const count = (t: number) => {
          if (!date.length) return Math.floor(clamp((t - T.sew) / (T.heartEnd - T.sew)) * all.length);
          if (t < T.heart) {
            const p = clamp((t - T.sew) / (T.dateEnd - T.sew));
            // sets off gently, then an even hand
            return Math.floor((p < 0.12 ? (p * p) / 0.24 : p - 0.06) * (1 / 0.94) * date.length);
          }
          return date.length + Math.floor(clamp((t - T.heart) / (T.heartEnd - T.heart)) * heart.length);
        };
        /** Point of the needle, its angle, how far above the cloth it is (block units; below 0 it is through). */
        const hand = (t: number): { tip: Pt; angle: number; up: number; under?: Pt } => {
          const mid: Pt = [BLOCK.w / 2, 30];
          const dir: Pt = [Math.cos(PINNED.angle), Math.sin(PINNED.angle)];
          const at0: Pt = [mid[0] + PINNED.tip[0], mid[1] + PINNED.tip[1]];
          const out = NEEDLE * UNDER[1] * ease(t / 620);
          const free: Pt = [at0[0] + dir[0] * out, at0[1] + dir[1] * out];
          if (t < T.sew) {
            const m = ease((t - 380) / (T.sew - 380));
            const p = mixPt(free, path[0], m);
            return {
              tip: [p[0], p[1] - Math.sin(m * Math.PI) * 16],
              angle: mix(PINNED.angle, HELD, m),
              up: ease((t - 300) / 300) * mix(1, 0.5, m) * 14,
              under: [UNDER[0] - out / NEEDLE, UNDER[1] - out / NEEDLE],
            };
          }
          const bob = (ms: number) => Math.sin(((ms - T.sew) / 1000) * Math.PI * 2 * 4.2 + Math.PI / 2);
          const n = Math.min(path.length - 1, count(t));
          let tip = path[n];
          let up = 1 + 11 * bob(t);
          if (date.length && t > T.dateEnd && t < T.heart) {
            const m = ease((t - T.dateEnd) / (T.heart - T.dateEnd));
            tip = mixPt(path[date.length - 1], path[date.length], m);
            up = mix(up, 12, Math.sin(m * Math.PI));
          }
          if (t > T.heartEnd) {
            const m = (t - T.heartEnd) / 1500;
            up = mix(up, 26, ease(m * 3));
            tip = [tip[0] + 1100 * m * m, tip[1] - 680 * m * m - 20 * ease(m * 3)];
          }
          return { tip, angle: HELD + 0.05 * Math.sin(t / 420), up };
        };
        const eyeOf = (h: ReturnType<typeof hand>): Pt => {
          const l = NEEDLE * 0.915 + h.up;
          return [h.tip[0] + Math.cos(h.angle) * l, h.tip[1] + Math.sin(h.angle) * l];
        };
        /** The thread behind the needle, from the cloth to the eye. */
        const thread = (t: number): Pt[] => {
          const h = hand(Math.max(0, t));
          const eye = eyeOf(h);
          const N = 140;
          const dragged = () => {
            const mid: Pt = [BLOCK.w / 2, 30];
            const line = loose.map((p): Pt => [p[0] + mid[0], p[1] + mid[1]]);
            for (let k = 16; k < t; k += 16) line.push(eyeOf(hand(k)));
            line.push(eye);
            return tailOf(line, mix(660, 64, ease(t / 950)), N);
          };
          if (t < T.sew) return dragged();
          const from = path[Math.min(path.length - 1, count(t))];
          const a = h.angle;
          const sway = Math.sin(t / 260) * 3;
          const held = bezier(
            from,
            [from[0] + 26, from[1] + 12 + sway],
            [eye[0] + Math.cos(a + 1.1) * 46, eye[1] + Math.sin(a + 1.1) * 46 + sway],
            eye,
            N,
          );
          if (t > T.heartEnd) return tailOf(held, mix(200, 40, ease((t - T.heartEnd) / 500)), N);
          const m = ease((t - T.sew) / 320);
          if (m >= 1) return held;
          const was = dragged();
          return held.map((p, i) => mixPt(was[Math.min(was.length - 1, i)], p, m));
        };

        const drawNeedle = (h: ReturnType<typeof hand>, shadow: boolean) => {
          const l = NEEDLE;
          const thick = (l * needle.height) / needle.width;
          // visible stretches along the needle, 0 at the point
          const cuts: Pt[] = [];
          if (h.under && h.under[1] > 0) {
            if (h.under[0] > 0) cuts.push([0, h.under[0]]);
            cuts.push([h.under[1], 1]);
          } else cuts.push([clamp(-h.up / l), 1]);
          const lift = Math.max(0, h.up);
          x.save();
          x.translate(h.tip[0], h.tip[1]);
          if (shadow) x.translate(1.2 + lift * 0.5, 1.8 + lift * 0.7);
          x.rotate(h.angle + (shadow ? 0.05 : 0));
          for (const [a, b] of cuts) {
            // as it goes down the needle slides along itself into the cloth
            const push = Math.max(h.up, h.under && h.under[1] > 0 ? 0 : -999);
            if (shadow) {
              x.strokeStyle = "rgb(58 36 8 / 0.1)";
              x.lineCap = "round";
              for (const k of [2.2, 1.5, 0.8]) {
                x.lineWidth = thick * k * 0.62;
                x.beginPath();
                x.moveTo(a * l + push + 3, 0);
                x.lineTo(b * l + push - 1, 0);
                x.stroke();
              }
            } else
              x.drawImage(
                needle,
                a * needle.width,
                0,
                (b - a) * needle.width,
                needle.height,
                a * l + push,
                -thick / 2,
                (b - a) * l,
                thick,
              );
          }
          x.restore();
        };

        show.current = (t) => {
          // --- the camera: near the heart, in to the first figure, along the date, then back to the whole card
          const h0 = (words.date ? 0 : 1) * 8;
          const along = date.length ? mix(22, BLOCK.w - 22, clamp((t - T.sew) / (T.dateEnd - T.sew))) : BLOCK.w / 2;
          const toDate = ease(t / 1500);
          const toHeart = ease((t - T.dateEnd + 250) / 900);
          let cx = mix(BLOCK.w / 2, along + 12, toDate);
          let cy = mix(26, 12 + h0, toDate);
          cx = mix(cx, BLOCK.w / 2 + 8, toHeart);
          cy = mix(cy, date.length ? 48 : 30, toHeart);
          let z = mix(mix(2, 3.2, toDate), 2.7, toHeart);
          const back = clamp((t - T.back) / (T.card - T.back));
          const b = back < 0.5 ? 4 * back ** 3 : 1 - (2 - 2 * back) ** 3 / 2;
          z = Math.exp(mix(Math.log(z), 0, b));
          const w0 = mixPt([g.x + cx * g.u, g.y + cy * g.u], [g.w / 2, g.vh / 2], b);
          const r = -0.05 * toDate * (1 - b);

          const { vw, vh, dpr } = g;
          x.setTransform(dpr, 0, 0, dpr, 0, 0);
          x.translate(vw / 2, vh / 2);
          x.rotate(r);
          x.scale(z, z);
          x.translate(-w0[0], -w0[1]);
          // --- the cloth, from the fine tile near and the small one far, crossing over in between
          const reach = Math.hypot(vw, vh) / 2 / z + 2;
          const lay = (p: CanvasPattern, size: number, alpha: number) => {
            x.save();
            x.globalAlpha = alpha;
            x.scale(TILE / size, TILE / size);
            x.fillStyle = p;
            const q = size / TILE;
            x.fillRect((w0[0] - reach) * q, (w0[1] - reach) * q, reach * 2 * q, reach * 2 * q);
            x.restore();
          };
          x.imageSmoothingQuality = "high";
          const nearness = clamp((z - 1.35) / 0.4);
          if (nearness < 1) lay(small, far.width, 1);
          if (nearness > 0) lay(near, fine.width, nearness);

          // --- what is sewn so far
          x.translate(g.x, g.y);
          x.scale(g.u, g.u);
          const n = t > 0 ? count(t) : 0;
          if (n > 0) {
            sewn ??= layer();
            for (; sewn.done < n; sewn.done++) {
              drawStitchShadow(sewn.soft.x, all[sewn.done]);
              drawStitch(sewn.body.x, all[sewn.done], GOLD, sewn.done);
            }
            x.globalAlpha = SHADOW;
            x.drawImage(sewn.soft.c, -PAD, -PAD, sewn.soft.c.width / SHADOW_K, sewn.soft.c.height / SHADOW_K);
            x.globalAlpha = 1;
            x.drawImage(sewn.body.c, -PAD, -PAD, sewn.body.c.width / sewn.k, sewn.body.c.height / sewn.k);
          }
          // --- needle and thread
          if (t < T.heartEnd + 1500) {
            const h = hand(Math.max(0, t));
            drawNeedle(h, true);
            drawThread(x, thread(Math.max(0, t)), 1.25, GOLD, 1 + Math.max(0, h.up) * 0.04);
            drawNeedle(h, false);
          }

          // --- the rest of the card follows the same camera
          const el = cardRef.current;
          if (el) {
            el.style.visibility = t > T.back - 100 ? "visible" : "hidden";
            const left = (vw - g.w) / 2;
            el.style.transform = `translate(${vw / 2 - left}px, ${vh / 2}px) rotate(${r}rad) scale(${z}) translate(${-w0[0]}px, ${-w0[1]}px)`;
          }
          if (shade.current) shade.current.style.opacity = String(1 - b);
        };
        const still = () => {
          if (gone || stage.current?.dataset.playing !== undefined) return;
          g = measure();
          show.current?.(0);
        };
        still();
        void document.fonts.ready.then(still);
        window.addEventListener("resize", still);
        cleanup = () => window.removeEventListener("resize", still);
      })
      .catch(() => {});
    return () => {
      gone = true;
      show.current = null;
      cleanup();
    };
  }, [words.date]);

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
      // the clock starts with the first picture drawn, so nothing is skipped on a slow connection
      if (!start && show.current) start = now;
      const t = start ? now - start : 0;
      show.current?.(t);
      if (t < T.end) raf = requestAnimationFrame(frame);
      else onEnd();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, onEnd]);

  return (
    <div ref={stage} className={s.stcStage} data-playing={playing ? "" : undefined} aria-hidden>
      <canvas ref={canvas} className={s.stcCanvas} />
      <span ref={shade} className={s.stcShade} />
      <div ref={cardRef} className={s.stcFlying}>
        <Card words={words} boxRef={box} />
      </div>
      <span className={s.stcLight} />
    </div>
  );
}

/** The whole embroidered card, the first screen of the page (the opening ends on it). */
export function StitchedScene({ words }: { words: StitchedWords }) {
  return (
    <div className={s.stcScene}>
      <Card words={words} sewn />
      <span className={s.stcLight} />
    </div>
  );
}
