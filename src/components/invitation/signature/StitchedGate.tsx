"use client";

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { BLOCK, drawStitch, drawStitchShadow, GOLD, sewDate, sewHeart, sewInk, type Stitch } from "./stitch";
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
  /** "12.06.2027"; left out when the host has not given it yet or hides it under a foil: the names are sewn instead. */
  date?: string;
  /** The date in words, for screen readers. */
  dateLabel?: string;
}

/** What the machine sews when it has no date: the names, in one line or two. Empty when there are no names either. */
function namesOf(w: StitchedWords): string[] {
  if (w.date) return [];
  const [a, b] = [w.nameA.trim(), w.nameB.trim()];
  if (!b) return a ? [a] : [];
  return a.length + b.length + 3 <= 18 ? [`${a} ${w.and} ${b}`] : [a, `${w.and} ${b}`];
}
/** Height of the embroidered block for that many lines of names. */
const heightOf = (lines: number) => (lines > 1 ? 112 : BLOCK.h);

interface Sewing {
  date: Stitch[];
  heart: Stitch[];
  h: number;
}

/** The stitches of the block. Names are sewn from the letters of the template's own font, whatever the script. */
async function sew(date: string | undefined, lines: string[], box: HTMLElement): Promise<Sewing> {
  if (date || !lines.length) return { ...sewDate(date), h: BLOCK.h };
  const { fontFamily, fontWeight } = getComputedStyle(box);
  const text = lines.join(" ");
  // the first family only: next/font's stand-in after it is a local face that a phone may not have
  await document.fonts.load(`${fontWeight} 40px ${fontFamily.split(",")[0]}`, text).catch(() => {});
  const k = 5;
  const tall = 42;
  const c = document.createElement("canvas");
  c.width = BLOCK.w * k;
  c.height = tall * k;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const rtl = /[\u0600-\u06ff]/.test(text);
  const font = (size: number) => `${fontWeight} ${size}px ${fontFamily}`;
  // one size for all the lines
  const inks = lines.map((line) => {
    x.font = font(100);
    x.direction = rtl ? "rtl" : "ltr";
    x.textAlign = "left";
    return { line, m: x.measureText(line) };
  });
  const size = Math.min(
    ...inks.map(({ m }) =>
      Math.min(
        ((BLOCK.w - 6) * 100) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
        ((tall - 3) * 100) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
      ),
    ),
  );
  const out: Stitch[] = [];
  inks.forEach(({ line, m }, i) => {
    const s = size / 100;
    const wide = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) * s;
    const high = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * s;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, BLOCK.w, tall);
    x.font = font(size);
    x.direction = rtl ? "rtl" : "ltr";
    x.textAlign = "left";
    const left = (BLOCK.w - wide) / 2 + m.actualBoundingBoxLeft * s;
    const base = (tall - high) / 2 + m.actualBoundingBoxAscent * s;
    x.fillText(line, left, base);
    // thread has a body: the hairlines of a script are wider once sewn
    x.lineWidth = 0.9;
    x.lineJoin = "round";
    x.strokeText(line, left, base);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const ink = (px: number, py: number) => {
      const [u, v] = [Math.round(px * k), Math.round(py * k)];
      return u >= 0 && v >= 0 && u < c.width && v < c.height && d[(v * c.width + u) * 4 + 3] > 127;
    };
    const down = i * 40;
    const move = ([a, b]: Pt): Pt => [a, b + down];
    for (const st of sewInk(ink, BLOCK.w, tall, base - size * 0.16, rtl))
      out.push({ ...st, a: move(st.a), b: move(st.b), at: move(st.at!) });
  });
  const h = heightOf(lines.length);
  return { date: out, heart: sewHeart({ ...BLOCK.heart, y: h - 14 }), h };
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
  const sewnNames = namesOf(words);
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
      {/* without a date, the machine writes the names instead: they are not printed twice */}
      {!sewnNames.length && (
        <p className={s.stcNames} data-lines={oneLine ? 1 : 3} style={{ "--n": Math.max(letters, 6) } as CSSProperties}>
          <span className={s.stcSilk}>{words.nameA}</span>
          {words.nameB && (
            <>
              <span className={`${s.stcSilk} ${s.stcAnd}`}>{words.and}</span>
              <span className={s.stcSilk}>{words.nameB}</span>
            </>
          )}
        </p>
      )}
      <div
        ref={boxRef}
        className={s.stcDate}
        data-names={sewnNames.length || undefined}
        style={{ aspectRatio: `${BLOCK.w} / ${heightOf(sewnNames.length)}` }}
      >
        {sewn && (
          <SewnDate date={words.date} names={sewnNames.join("\n")} label={words.dateLabel ?? sewnNames.join(" ")} />
        )}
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
function shadowLayer(k: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil((BLOCK.w + 2 * PAD) * k);
  c.height = Math.ceil((h + 2 * PAD) * k);
  const x = c.getContext("2d")!;
  x.scale(k, k);
  x.translate(PAD, PAD);
  return { c, x };
}
/** Room around the block, so that no stitch or shadow is cut. */
const PAD = 4;
const SHADOW = 0.42;
const SHADOW_K = 1.4;

/** The finished date (or names) and heart, sewn once at the size of the phone's pixels. */
function SewnDate({ date, names, label }: { date?: string; names: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let last = 0;
    let gone = false;
    let sewing: Promise<Sewing> | undefined;
    const paint = async () => {
      const width = c.clientWidth;
      if (!width || width === last) return;
      last = width;
      sewing ??= sew(date, names ? names.split("\n") : [], c.parentElement!);
      const { date: d, heart, h } = await sewing;
      if (gone || width !== last) return;
      const k = (width / (BLOCK.w + 2 * PAD)) * Math.min(3, window.devicePixelRatio || 1);
      c.width = Math.round((BLOCK.w + 2 * PAD) * k);
      c.height = Math.round((h + 2 * PAD) * k);
      const x = c.getContext("2d");
      if (!x) return;
      const all = [...d, ...heart];
      const soft = shadowLayer(SHADOW_K, h);
      all.forEach((st) => drawStitchShadow(soft.x, st));
      x.imageSmoothingQuality = "high";
      x.globalAlpha = SHADOW;
      x.drawImage(soft.c, 0, 0, c.width, c.height);
      x.globalAlpha = 1;
      x.setTransform(k, 0, 0, k, PAD * k, PAD * k);
      all.forEach((st, i) => drawStitch(x, st, GOLD, i));
    };
    // the page under the opening has no size until it loads (data-cold): sew when it gets one
    const seen = new ResizeObserver(() => void paint());
    seen.observe(c);
    return () => {
      gone = true;
      seen.disconnect();
    };
  }, [date, names]);
  const h = heightOf(names ? names.split("\n").length : 0);
  return (
    <canvas
      ref={ref}
      className={s.stcSewn}
      style={{ top: `${(-PAD / h) * 100}%`, height: `${((h + 2 * PAD) / h) * 100}%` }}
      role={label ? "img" : undefined}
      aria-label={label}
    />
  );
}

/* ---------- the opening ---------- */

/** Milliseconds: the machine starts, has sewn the date, then the heart; the camera steps back; the card is whole; the end. */
const T = { sew: 900, dateEnd: 6500, heartEnd: 7900, back: 7900, card: 10500, end: 11100 };
/** How far the cloth lies back under the machine, in degrees: the angle machine.py photographs it from. */
const TILT = 46;
/**
 * The pictures of the machine, in parts of their width: where the needle's point is, how much of them one unit of
 * machine.py takes upwards; then sizes in those units.
 */
const SHOT = { x: 0.56, y: 2.06, up: 0.0764, units: 9.77, far: 19, eye: 0.56 };
/** How small everything is at the start: the camera comes closer while the first figures are sewn (Mohamed, Jan 1 2027). */
const FAR = 0.56;
/** When it is there, in milliseconds. */
const NEAR = 4300;
/** The cloth's turn at the start, in radians. */
const SLANT = -0.44;
/** Turns of the machine in a second. */
const BEAT = 5.5;
/** Beats averaged on each side for the needle's way: more is calmer, less is closer to the stitches. */
const REACH = 45;
const ZOOM = 2.3;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPt = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** How far into its move the camera is on the first picture. */
const SET = ease(600 / (NEAR + 600));

/** One beat of the sewing: where the needle is, how many stitches are done, whether it only travels to the next figure. */
interface Beat {
  p: Pt;
  done: number;
  hop: number;
}

/** Averages the places over `reach` beats on each side. */
function soften(list: Pt[], reach: number): Pt[] {
  const sum: Pt[] = [[0, 0]];
  for (const p of list) sum.push([sum[sum.length - 1][0] + p[0], sum[sum.length - 1][1] + p[1]]);
  return list.map((_, i) => {
    const [a, b] = [Math.max(0, i - reach), Math.min(list.length, i + reach + 1)];
    return [(sum[b][0] - sum[a][0]) / (b - a), (sum[b][1] - sum[a][1]) / (b - a)];
  });
}

/** The way of the needle over the stitches, with the time it takes to travel where the thread is cut. */
function wayOf(list: Stitch[], from?: Pt, already = 0): Beat[] {
  const out: Beat[] = [];
  let last = from;
  list.forEach((st, k) => {
    const p: Pt = st.at ?? [(st.a[0] + st.b[0]) / 2, (st.a[1] + st.b[1]) / 2];
    const gap = last ? Math.hypot(p[0] - last[0], p[1] - last[1]) : 0;
    if (last && gap > 5) {
      const n = Math.round(gap * 1.5 + 8);
      for (let i = 1; i < n; i++)
        out.push({ p: mixPt(last, p, ease(i / n)), done: already + k, hop: Math.sin((i / n) * Math.PI) });
    }
    out.push({ p, done: already + k + 1, hop: 0 });
    last = p;
  });
  const soft = soften(
    out.map((b) => b.p),
    REACH,
  );
  return out.map((b, i) => ({ ...b, p: soft[i] }));
}

/**
 * Point de coeur (SG43): cream linen under an embroidery machine (Mohamed, Jan 1 2027: machine stitches, and a machine
 * like the one of a picture he sent doing the writing). On the tap it sews the wedding date, stitch by stitch, then a
 * small heart; it lifts away, the cloth comes up flat and the camera steps back to the whole embroidered card, which is
 * also the first screen of the page. The cloth is one canvas laid back in perspective; the machine is our own model
 * (machine.py) in three pictures, seen from the same angle: what stays, what goes up and down, and their shadow. The
 * date is the host's own, so it is really sewn on the phone, not filmed.
 */
export function Stitched({ words, playing, onEnd }: { words: StitchedWords; playing: boolean; onEnd: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /** Draws the opening at a moment (0: closed); set once the pictures are there. */
  const show = useRef<((t: number) => void) | null>(null);

  const names = namesOf(words).join("\n");
  useEffect(() => {
    let gone = false;
    let cleanup = () => {};
    const c = canvas.current;
    const x = c?.getContext("2d");
    const head = machine.current;
    if (!c || !x || !head) return;
    const load = (name: string) => {
      const img = new Image();
      img.src = `${ART}/${name}.webp`;
      return img.decode().then(() => img);
    };
    const [cast, arm, clip, strand] = [...head.children] as HTMLElement[];
    const bar = clip.firstElementChild as HTMLElement;
    void (async () => {
      const { date, heart, h } = await sew(words.date, names ? names.split("\n") : [], box.current!);
      if (gone) return;
      const all = [...date, ...heart];
      const first = wayOf(date);
      const then = wayOf(heart, first.at(-1)?.p, date.length);
      const way = [...first, ...then];
      // the cloth glides; the machine makes up the difference, so that its needle is always on the stitch
      const glide = soften(
        way.map((b) => b.p),
        110,
      );

      void Promise.all([
        load("linen"),
        load("linen-s"),
        load("machine-needle"),
        load("machine-arm"),
        load("machine-shade"),
      ])
        .then(([fine, far]) => {
          if (gone) return;
          const [near, small] = [x.createPattern(fine, "repeat")!, x.createPattern(far, "repeat")!];
          const [cos, sin] = [Math.cos((TILT * Math.PI) / 180), Math.sin((TILT * Math.PI) / 180)];
          const measure = () => {
            const gate = stage.current!.parentElement!;
            const [vw, vh] = [gate.clientWidth, gate.clientHeight];
            /** Where the needle works on the screen. */
            const at: Pt = [vw * 0.5 + Math.min(vw, 520) * 0.04, vh * 0.6];
            const size = Math.max(1.16 * Math.min(vw, 520), at[1] / 1.26 + 30);
            // from too far, the top of the machine would show
            const start = Math.max(FAR, (at[1] + 12) / (SHOT.y * size));
            const depth = (size * SHOT.far) / SHOT.units;
            // the cloth laid back must still fill the screen, up to where it is lost in the shade
            const top = Math.min(900, (at[1] * depth) / Math.max(1, depth * cos - at[1] * sin));
            const low = ((vh - at[1]) * depth) / (depth * cos + (vh - at[1]) * sin) + 12;
            const wide = Math.max(at[0], vw - at[0]) * (1 + (top * sin) / depth) + 12;
            const [cw, ch] = [2 * wide, Math.max(top, at[1]) + Math.max(low, vh - at[1])];
            const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.8e6 / Math.max(1, cw * ch)));
            const [left, over] = [at[0] - wide, at[1] - Math.max(top, at[1])];
            c.width = Math.round(cw * dpr);
            c.height = Math.round(ch * dpr);
            Object.assign(c.style, { left: `${left}px`, top: `${over}px`, width: `${cw}px`, height: `${ch}px` });
            table.current!.style.transformOrigin = `${at[0]}px ${at[1]}px`;
            head.style.width = `${size}px`;
            const b = box.current!;
            return {
              vw,
              vh,
              dpr,
              at,
              start,
              size,
              depth,
              left,
              over,
              reach: Math.hypot(cw, ch),
              w: b.offsetParent!.clientWidth,
              x: b.offsetLeft,
              y: b.offsetTop,
              u: b.offsetWidth / BLOCK.w,
            };
          };
          let g = measure();
          const layer = () => {
            const k = Math.min(6, 2.6 * g.dpr * g.u);
            return { k, body: shadowLayer(k, h), soft: shadowLayer(SHADOW_K, h), done: 0 };
          };
          let sewn: ReturnType<typeof layer> | null = null;

          /** Beat of the sewing at t: sets off gently, then an even pace; the small heart goes faster. */
          const beatAt = (t: number) => {
            if (!first.length) return clamp((t - T.sew) / (T.heartEnd - T.sew)) * (way.length - 1);
            if (t < T.dateEnd) {
              const p = clamp((t - T.sew) / (T.dateEnd - T.sew));
              return (p < 0.1 ? (p * p) / 0.2 : p - 0.05) * (1 / 0.95) * first.length;
            }
            return first.length + clamp((t - T.dateEnd) / (T.heartEnd - T.dateEnd)) * (then.length - 1);
          };
          const along = (list: Pt[], i: number): Pt => {
            const k = Math.min(list.length - 1, Math.floor(i));
            return mixPt(list[k], list[Math.min(list.length - 1, k + 1)], i - k);
          };
          const spots = way.map((b) => b.p);

          show.current = (t) => {
            const { vw, vh, dpr, at } = g;
            const i = Math.min(way.length - 1, beatAt(t));
            const beat = way[Math.floor(i)];
            const needle = along(spots, i);
            const ground = along(glide, i);
            const back = clamp((t - T.back) / (T.card - T.back));
            const b = back < 0.5 ? 4 * back ** 3 : 1 - (2 - 2 * back) ** 3 / 2;
            // already moving on the first picture, and even to the eye: it grows by the same part each time
            const close = g.start ** (1 - clamp((ease((t + 600) / (NEAR + 600)) - SET) / (1 - SET)));
            const z = Math.exp(mix(Math.log(ZOOM * close), 0, b));
            const w0 = mixPt([g.x + ground[0] * g.u, g.y + ground[1] * g.u], [g.w / 2, g.vh / 2], b);
            const to = mixPt(at, [vw / 2, vh / 2], b);
            // the date starts on a slant across the screen and comes straight while it is sewn (Mohamed, Jan 1 2027)
            const r = SLANT * (1 - ease((t - T.sew - 600) / (T.dateEnd - 1100 - T.sew)));
            const lean = 1 - ease(b * 1.05);
            table.current!.style.transform = lean > 0 ? `perspective(${g.depth}px) rotateX(${TILT * lean}deg)` : "none";

            x.setTransform(dpr, 0, 0, dpr, -g.left * dpr, -g.over * dpr);
            x.translate(to[0], to[1]);
            x.rotate(r);
            x.scale(z, z);
            x.translate(-w0[0], -w0[1]);
            // --- the cloth, from the fine tile near and the small one far, crossing over in between
            const reach = g.reach / z + 2;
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
            const n = t > T.sew ? beat.done : 0;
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

            // --- the machine: its needle on the stitch, as the cloth lies
            const away = ease((t - T.heartEnd) / 900);
            head.style.visibility = away < 1 ? "visible" : "hidden";
            if (away < 1) {
              const k = g.u * z;
              const [dx, dy] = [(needle[0] - ground[0]) * k, (needle[1] - ground[1]) * k];
              const [fx, fy] = [dx * Math.cos(r) - dy * Math.sin(r), dx * Math.sin(r) + dy * Math.cos(r)];
              const s0 = g.depth / (g.depth - fy * sin);
              const unit = SHOT.up * g.size;
              const turning = ease((t - T.sew + 250) / 250) * (1 - ease((t - T.heartEnd) / 150));
              const wave = 0.5 + 0.5 * Math.cos(((t - T.sew) / 1000) * Math.PI * 2 * BEAT);
              const up = mix(0.8, mix(mix(-0.3, 0.5, wave), 0.9, beat.hop), turning);
              const [px, py] = [at[0] + fx * s0, at[1] + fy * cos * s0 - away * away * vh * 1.1];
              head.style.transform = `translate(${px - SHOT.x * g.size * close}px, ${py - SHOT.y * g.size * close}px) scale(${close})`;
              bar.style.transform = `translateY(${-up * unit}px)`;
              cast.style.opacity = String((1 - away) * (1 - away));
              arm.style.transform = `translateY(${beat.hop * -2}px)`;
              strand.style.transform = `scaleY(${up > 0 && away === 0 ? (up + SHOT.eye) * unit : 0})`;
            }

            // --- the rest of the card follows the same camera
            const el = cardRef.current;
            if (el) {
              el.style.visibility = t > T.back - 100 ? "visible" : "hidden";
              const left = (vw - g.w) / 2;
              el.style.transform = `translate(${to[0] - left}px, ${to[1]}px) rotate(${r}rad) scale(${z}) translate(${-w0[0]}px, ${-w0[1]}px)`;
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
    })();
    return () => {
      gone = true;
      show.current = null;
      cleanup();
    };
  }, [words.date, names]);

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
      <div ref={table} className={s.stcTable}>
        <canvas ref={canvas} className={s.stcCanvas} />
        <div ref={cardRef} className={s.stcFlying}>
          <Card words={words} boxRef={box} />
        </div>
      </div>
      <span ref={shade} className={s.stcShade} />
      {/* in this order: the shadow, what stays, what goes up and down (cut where it enters the cloth), the thread */}
      <div ref={machine} className={s.stcMachine}>
        {/* eslint-disable-next-line @next/next/no-img-element -- parts of the opening, first screen */}
        <img src={`${ART}/machine-shade.webp`} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
        <img src={`${ART}/machine-arm.webp`} alt="" />
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
          <img src={`${ART}/machine-needle.webp`} alt="" />
        </span>
        <i />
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
