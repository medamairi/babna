import type { CSSProperties, ReactNode } from "react";
import { Candle } from "./Candle";
import r from "./rituals.module.css";

/**
 * Openings drawn from Tunisian wedding rituals (Dec 10 2026, after the Far7a study): the objects of our own
 * celebrations instead of photoreal AI video. All SVG + CSS, in the template's colours, nothing heavy before the
 * tap.
 * - trace: a gold line draws an arched medina door by itself, nail by nail, then the leaves open.
 * - book: "the book of our story" (حكايتنا), an old leather-bound book tooled in gold between two candles; the cover
 *   opens, three leaves turn and the camera falls into the first page, which becomes the invitation.
 * (The sendouk became a Blender film played like the palace one; Mohamed removed the henna tray opening.)
 */
export type RitualKind = "trace" | "book";

interface Props {
  kind: RitualKind;
  state: "closed" | "opening" | "open";
  onOpen: () => void;
  label: string;
  monogram: string;
  sealSrc: string;
  /** Title tooled on the book's cover. */
  title?: ReactNode;
}

export function RitualStage({ kind, state, onOpen, label, monogram, sealSrc, title }: Props) {
  if (kind === "book") {
    return (
      <div className={r.stage} data-kind={kind} data-state={state}>
        <Book title={title} monogram={monogram} onOpen={onOpen} label={label} state={state} />
      </div>
    );
  }
  const tap = (
    <button type="button" className={r.tap} onClick={onOpen} aria-label={label} disabled={state !== "closed"}>
      <span className={r.traceSeal}>
        {(["a", "b"] as const).map((h) => (
          <span key={h} className={r.half} data-half={h}>
            {/* eslint-disable-next-line @next/next/no-img-element -- wax seal render, tiny and above the fold */}
            <img src={sealSrc} alt="" fetchPriority="high" />
            <span className={r.mono} aria-hidden>
              {monogram}
            </span>
          </span>
        ))}
      </span>
    </button>
  );
  return (
    <div className={r.stage} data-kind={kind} data-state={state}>
      <TraceDoor tap={tap} />
    </div>
  );
}

/* ---------------------------------------------------------------- trace ---------------------------------- */

/** Arch of the doorway: centre (150, 178), the leaves meet at x = 150. */
const ARCH_OUT = "M14 548 V178 A136 136 0 0 1 286 178 V548";
const ARCH_MID = "M26 548 V178 A124 124 0 0 1 274 178 V548";
const LEAF_L = "M34 548 V178 A116 116 0 0 1 150 62 V548 Z";

/** Points of the nail pattern of a medina door, for the left leaf (mirrored for the right one). */
function nails(): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  // border of nails following the leaf's edge, 10 px inside
  for (let a = 180; a <= 268; a += 8) {
    const rad = (a * Math.PI) / 180;
    pts.push({ x: 150 + 104 * Math.cos(rad), y: 178 + 104 * Math.sin(rad) });
  }
  for (let y = 190; y <= 530; y += 17) pts.push({ x: 46, y });
  for (let y = 120; y <= 530; y += 17) pts.push({ x: 138, y });
  for (let x = 63; x <= 121; x += 17) pts.push({ x, y: 530 });
  // pointed arch of nails in the upper panel
  for (let t = 0; t <= 1.0001; t += 1 / 7) {
    const a = Math.PI * (1 - t / 2);
    pts.push({ x: 92 + 30 * Math.cos(a) * (1 - t * 0.1), y: 250 - 70 * Math.sin(a) * t - 0 });
  }
  // lozenge of nails in the lower panel, with a cross of nails in it
  const cx = 92;
  const cy = 410;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const k = 1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
    pts.push({ x: cx + 38 * Math.cos(a) * k, y: cy + 62 * Math.sin(a) * k });
  }
  for (const d of [-36, -18, 18, 36]) pts.push({ x: cx, y: cy + d });
  for (const d of [-20, 20]) pts.push({ x: cx + d, y: cy });
  pts.push({ x: cx, y: cy });
  return pts.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
}
const NAILS = nails();

function Leaf({ side }: { side: "L" | "R" }) {
  const flip = side === "R" ? "matrix(-1 0 0 1 300 0)" : undefined;
  return (
    <div className={`${r.leaf} ${side === "L" ? r.leafL : r.leafR}`}>
      <svg viewBox="0 0 300 560" aria-hidden>
        <g transform={flip}>
          <path className={r.leafFill} d={LEAF_L} />
          <path className={r.line} pathLength={1} d={LEAF_L} style={{ "--d": "0.7s" } as CSSProperties} />
          {/* panels */}
          <path
            className={r.line}
            pathLength={1}
            d="M58 300 V246 Q58 168 120 150 L126 150 V300 Z"
            style={{ "--d": "1.1s" } as CSSProperties}
          />
          <rect
            className={r.line}
            pathLength={1}
            x="58"
            y="330"
            width="68"
            height="160"
            style={{ "--d": "1.3s" } as CSSProperties}
          />
          {NAILS.map((p, i) => (
            <circle
              key={i}
              className={r.nail}
              cx={p.x}
              cy={p.y}
              r={i % 5 === 0 ? 2.6 : 2}
              style={{ "--d": `${1.5 + (i / NAILS.length) * 1.6}s` } as CSSProperties}
            />
          ))}
          {/* knocker */}
          <g className={r.knocker} style={{ "--d": "2.9s" } as CSSProperties}>
            <circle cx="122" cy="318" r="4" />
            <path d="M122 322 C108 334 108 356 122 362 C136 356 136 334 122 322 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function TraceDoor({ tap }: { tap: ReactNode }) {
  return (
    <div className={r.door}>
      <svg className={r.doorway} viewBox="0 0 300 560" aria-hidden>
        <defs>
          <radialGradient id="traceLight" cx="50%" cy="55%" r="60%">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".55" stopColor="#fffaf0" />
            <stop offset="1" stopColor="var(--sg-gold-3)" stopOpacity=".55" />
          </radialGradient>
        </defs>
        <path d={ARCH_MID} fill="url(#traceLight)" />
      </svg>
      <Leaf side="L" />
      <Leaf side="R" />
      <svg className={r.frame} viewBox="0 0 300 560" aria-hidden>
        <path
          className={`${r.line} ${r.lineBold}`}
          pathLength={1}
          d={ARCH_OUT}
          style={{ "--d": "0s" } as CSSProperties}
        />
        <path className={r.line} pathLength={1} d={ARCH_MID} style={{ "--d": "0.35s" } as CSSProperties} />
        {/* keystone and the little studs along the arch */}
        {Array.from({ length: 13 }, (_, i) => {
          const a = Math.PI + (i / 12) * Math.PI;
          return (
            <circle
              key={i}
              className={r.nail}
              cx={Math.round((150 + 130 * Math.cos(a)) * 10) / 10}
              cy={Math.round((178 + 130 * Math.sin(a)) * 10) / 10}
              r={i === 6 ? 3.4 : 2.2}
              style={{ "--d": `${0.9 + i * 0.06}s` } as CSSProperties}
            />
          );
        })}
        <path className={r.line} pathLength={1} d="M2 548 H298" style={{ "--d": "0.2s" } as CSSProperties} />
      </svg>
      {tap}
    </div>
  );
}

/* ----------------------------------------------------------------- book ---------------------------------- */

/** Gold tooling of the cover: double fillet, corner fleurons and the lozenge around the medallion. */
function Tooling() {
  const corner = "M0 26 C10 26 16 20 16 10 C16 4 20 0 26 0 M8 34 C20 30 30 20 34 8";
  return (
    <svg className={r.tooling} viewBox="0 0 300 420" preserveAspectRatio="none" aria-hidden>
      <rect x="16" y="16" width="268" height="388" rx="3" className={r.fillet} />
      <rect x="24" y="24" width="252" height="372" rx="2" className={r.filletThin} />
      {[
        [30, 30, 1, 1],
        [270, 30, -1, 1],
        [30, 390, 1, -1],
        [270, 390, -1, -1],
      ].map(([x, y, sx, sy], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
          <path d={corner} className={r.filletThin} />
          <circle cx="9" cy="9" r="2.6" className={r.stud} />
        </g>
      ))}
      <path d="M150 92 L252 210 L150 328 L48 210 Z" className={r.filletThin} />
      <path d="M150 104 L240 210 L150 316 L60 210 Z" className={r.filletDot} />
      {[92, 328].map((y) => (
        <circle key={y} cx="150" cy={y} r="3.2" className={r.stud} />
      ))}
      {[48, 252].map((x) => (
        <circle key={x} cx={x} cy="210" r="3.2" className={r.stud} />
      ))}
    </svg>
  );
}

function Book({
  title,
  monogram,
  onOpen,
  label,
  state,
}: {
  title?: ReactNode;
  monogram: string;
  onOpen: () => void;
  label: string;
  state: "closed" | "opening" | "open";
}) {
  return (
    <>
      <div className={r.bookLight} aria-hidden />
      <div className={r.book}>
        <div className={r.bookBody}>
          <div className={r.bookBack} aria-hidden />
          <div className={r.foreEdge} aria-hidden />
          <div className={r.headEdge} aria-hidden />
          {/* the first page, where the camera falls at the end */}
          <div className={r.firstPage} aria-hidden>
            <svg viewBox="0 0 120 24" className={r.pageOrn}>
              <path d="M4 12 H48 M72 12 H116 M60 4 L68 12 L60 20 L52 12 Z" />
            </svg>
            <span className={r.pageMono}>{monogram}</span>
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className={r.leaf2} style={{ "--i": i } as CSSProperties} aria-hidden>
              <span className={r.leafFront} />
              <span className={r.leafBack} />
            </div>
          ))}
          <span className={r.bookmark} aria-hidden />
          <div className={r.cover}>
            <span className={r.coverInside} aria-hidden />
            <button
              type="button"
              className={r.coverFront}
              onClick={onOpen}
              aria-label={label}
              disabled={state !== "closed"}
            >
              <span className={r.spineBands} aria-hidden />
              <Tooling />
              <span className={r.coverTitle}>{title}</span>
              <span className={r.medal} aria-hidden>
                <span>{monogram}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
      <Candle id="bkc1" len={150} className={r.gateCandle} style={{ insetInlineStart: "3cqw" }} />
      <Candle id="bkc2" len={96} delay={0.7} className={r.gateCandle} style={{ insetInlineStart: "13cqw" }} />
      <Candle id="bkc3" len={124} delay={0.35} className={r.gateCandle} style={{ insetInlineEnd: "3cqw" }} />
      <Candle id="bkc4" len={70} delay={1.1} className={r.gateCandle} style={{ insetInlineEnd: "15cqw" }} />
    </>
  );
}
