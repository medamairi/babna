import type { CSSProperties } from "react";
import r from "./rituals.module.css";

/**
 * An old candle on a bronze chamberstick, drawn in SVG (Hikayetna, Dec 10 2026: "an old paper of book with candles
 * on the edges", then "older, classic, historical"): yellowed wax melted unevenly with long drips, a wax pool in the
 * dish, a ring handle. The flame flickers and its warm halo breathes in CSS; nothing loads.
 * `id` keeps the gradient ids unique on the page; `len` is the height of the wax in SVG units.
 */
export function Candle({
  id,
  len = 110,
  delay = 0,
  className,
  style,
}: {
  id: string;
  len?: number;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const top = 46;
  const base = top + len;
  const h = base + 30;
  const d1 = Math.round(len * 0.42);
  const d2 = Math.round(len * 0.24);
  const d3 = Math.round(len * 0.62);
  return (
    <svg
      className={`${r.candle} ${className ?? ""}`}
      viewBox={`0 0 80 ${h}`}
      style={{ "--cd": `${delay}s`, aspectRatio: `80 / ${h}`, ...style } as CSSProperties}
      aria-hidden
    >
      <defs>
        <radialGradient id={`${id}h`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFE2A0" stopOpacity=".8" />
          <stop offset=".45" stopColor="#FFD07A" stopOpacity=".24" />
          <stop offset="1" stopColor="#FFD07A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}f`} cx="50%" cy="72%" r="62%">
          <stop offset="0" stopColor="#FFFFF0" />
          <stop offset=".35" stopColor="#FFE6A0" />
          <stop offset=".7" stopColor="#F39E35" />
          <stop offset="1" stopColor="#C9561A" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#C9B184" />
          <stop offset=".28" stopColor="#EADBB4" />
          <stop offset=".55" stopColor="#F6ECD2" />
          <stop offset="1" stopColor="#BFA676" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1">
          <stop offset="0" stopColor="#3E2C14" />
          <stop offset=".35" stopColor="color-mix(in srgb, var(--sg-gold-2) 70%, #4a3315)" />
          <stop offset=".55" stopColor="color-mix(in srgb, var(--sg-gold-3) 70%, #6a4c22)" />
          <stop offset="1" stopColor="#3A2912" />
        </linearGradient>
      </defs>
      <circle className={r.halo} cx="40" cy="30" r="32" fill={`url(#${id}h)`} />
      {/* yellowed wax, melted lower on one side, with long drips */}
      <path d={`M28 ${top + 6} q4 -6 8 -3 q4 3 8 1 q4 -3 8 2 V${base} H28 Z`} fill={`url(#${id}w)`} />
      <path d={`M29 ${top + 6} q4 -5 8 -2 q4 2 8 0 q4 -2 7 2 q-6 5 -12 4 q-7 0 -11 -4 z`} fill="#F7EED7" />
      <path d={`M51 ${top + 6} q3 1 3 6 v${d1} q0 4 -2 4 q-2 0 -2 -4 v-${d1 - 6} z`} fill="#EFE2C2" />
      <path d={`M30 ${top + 8} q-3 2 -3 6 v${d2} q0 3 2 3 q2 0 2 -3 v-${d2 - 4} z`} fill="#E6D6B0" />
      <path
        d={`M41 ${top + 9} q2 0 2 5 v${d3} q0 4 -1.6 4 q-1.6 0 -1.6 -4 v-${d3 - 2} z`}
        fill="#F3E8CB"
        opacity=".9"
      />
      {/* wick and flame */}
      <path d={`M40 ${top + 3} q1 -4 -1 -8`} stroke="#2B1C10" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <g className={r.flame}>
        <path d="M39 13 C45 23 46.5 31 39 41 C31.5 31 33 23 39 13 Z" fill={`url(#${id}f)`} />
        <ellipse cx="39" cy="37" rx="2.1" ry="3.4" fill="#9CB8D9" opacity=".5" />
      </g>
      {/* bronze chamberstick: socket, wax pool, wide dish and ring handle */}
      <ellipse cx="66" cy={base + 10} rx="9" ry="7" fill="none" stroke={`url(#${id}b)`} strokeWidth="3.4" />
      <path d={`M4 ${base + 14} q36 14 72 0 l-4 8 q-32 12 -64 0 z`} fill={`url(#${id}b)`} />
      <ellipse cx="40" cy={base + 13} rx="36" ry="7" fill={`url(#${id}b)`} />
      <ellipse cx="40" cy={base + 12} rx="30" ry="4.6" fill="#2E200F" opacity=".35" />
      <ellipse cx="44" cy={base + 11} rx="16" ry="3" fill="#EADBB4" />
      <path d={`M25 ${base - 4} h30 l-3 14 h-24 z`} fill={`url(#${id}b)`} />
      <ellipse cx="40" cy={base - 4} rx="15" ry="3" fill="color-mix(in srgb, var(--sg-gold-3) 60%, #6a4c22)" />
    </svg>
  );
}

/** Candles standing at the edges of a section of the old page, cropped by the screen like the flowers. */
export function PageCandles({ id, side = "both" }: { id: string; side?: "start" | "end" | "both" }) {
  return (
    <div className={r.pageCandles} data-side={side} aria-hidden>
      {side !== "end" && (
        <>
          <Candle id={`${id}a`} len={150} style={{ insetInlineStart: -10, bottom: "2%" }} />
          <Candle id={`${id}b`} len={92} delay={0.6} style={{ insetInlineStart: 22, bottom: "1%" }} />
        </>
      )}
      {side !== "start" && (
        <>
          <Candle id={`${id}c`} len={120} delay={0.3} style={{ insetInlineEnd: -8, bottom: "2%" }} />
          {side === "end" && <Candle id={`${id}d`} len={78} delay={0.9} style={{ insetInlineEnd: 24, bottom: "1%" }} />}
        </>
      )}
    </div>
  );
}
