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

/**
 * A whitewashed wooden lantern (Mohamed, Dec 10: "replace the candles by lanterns", with a reference of distressed
 * white lanterns): a domed top with a small cupola and a ring, an X-braced glass body seen on its corner, a pillar
 * candle lit inside, a stepped plinth. SVG; the flame and its glow move in CSS.
 */
export function Lantern({
  id,
  len = 120,
  delay = 0,
  style,
}: {
  id: string;
  len?: number;
  delay?: number;
  style?: CSSProperties;
}) {
  const top = 62; // where the glass body starts
  const bot = top + len;
  const h = bot + 18;
  const wood = "#E9E1D0";
  const shade = "#CDBFA6";
  const line = "#857660";
  const cy = bot - 6 - len * 0.42; // top of the pillar candle
  return (
    <svg
      className={r.candle}
      viewBox={`0 0 100 ${h}`}
      style={{ "--cd": `${delay}s`, aspectRatio: `100 / ${h}`, ...style } as CSSProperties}
      aria-hidden
    >
      <defs>
        <radialGradient id={`${id}h`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFDC8E" stopOpacity=".95" />
          <stop offset=".5" stopColor="#FFC866" stopOpacity=".35" />
          <stop offset="1" stopColor="#FFD07A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}f`} cx="50%" cy="72%" r="62%">
          <stop offset="0" stopColor="#FFFFF0" />
          <stop offset=".4" stopColor="#FFE6A0" />
          <stop offset=".75" stopColor="#F39E35" />
          <stop offset="1" stopColor="#C9561A" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#E6D8BC" />
          <stop offset=".5" stopColor="#FBF3E2" />
          <stop offset="1" stopColor="#D9C8A6" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFEBC0" stopOpacity=".35" />
          <stop offset="1" stopColor="#FFD58A" stopOpacity=".55" />
        </linearGradient>
      </defs>
      {/* ring, cupola and dome */}
      <circle cx="50" cy="7" r="5" fill="none" stroke={line} strokeWidth="1.8" />
      <rect x="42" y="12" width="16" height="10" rx="1" fill={wood} stroke={line} strokeWidth=".8" />
      <path d="M44 14 v6 M50 14 v6 M56 14 v6" stroke={line} strokeWidth=".7" />
      <path d="M40 23 Q50 15 60 23 Z" fill={wood} stroke={line} strokeWidth=".8" />
      <rect x="36" y="23" width="28" height="4" fill={shade} stroke={line} strokeWidth=".6" />
      <path d="M14 50 Q16 30 50 27 Q84 30 86 50 Z" fill={wood} stroke={line} strokeWidth=".9" />
      <path d="M50 27 Q70 30 84 48" fill="none" stroke={shade} strokeWidth="5" opacity=".6" />
      <rect x="10" y="50" width="80" height="6" fill={wood} stroke={line} strokeWidth=".8" />
      <rect x="13" y="56" width="74" height="6" fill={shade} stroke={line} strokeWidth=".6" />
      {/* glass with its glow and the pillar candle inside */}
      <rect x="14" y={top} width="72" height={len} fill={`url(#${id}g)`} />
      <circle className={r.halo} cx="50" cy={cy - 8} r="34" fill={`url(#${id}h)`} />
      <rect x="40" y={cy} width="20" height={bot - 6 - cy} rx="2" fill={`url(#${id}c)`} />
      <ellipse cx="50" cy={cy + 1} rx="10" ry="2.4" fill="#FFF8E8" />
      <path d={`M50 ${cy + 1} v-5`} stroke="#2B1C10" strokeWidth="1.2" strokeLinecap="round" />
      <g className={r.flame} transform={`translate(0 ${cy - 47})`}>
        <path d="M50 18 C56 28 57.5 36 50 46 C42.5 36 44 28 50 18 Z" fill={`url(#${id}f)`} />
      </g>
      {/* the frame seen on its corner: two faces, each with its X brace */}
      <g stroke={line} strokeWidth=".7" fill={wood}>
        <rect x="12" y={top} width="5" height={len} />
        <rect x="47.5" y={top} width="5" height={len} />
        <rect x="83" y={top} width="5" height={len} fill={shade} />
        <rect x="12" y={top} width="76" height="4" />
        <rect x="12" y={bot - 4} width="76" height="4" />
      </g>
      <g stroke={wood} strokeWidth="3.4" strokeLinecap="square">
        <path d={`M17 ${top + 4} L47.5 ${bot - 4} M47.5 ${top + 4} L17 ${bot - 4}`} />
        <path d={`M52.5 ${top + 4} L83 ${bot - 4} M83 ${top + 4} L52.5 ${bot - 4}`} stroke={shade} />
      </g>
      <path
        d={`M17 ${top + 4} L47.5 ${bot - 4} M47.5 ${top + 4} L17 ${bot - 4} M52.5 ${top + 4} L83 ${bot - 4} M83 ${top + 4} L52.5 ${bot - 4}`}
        stroke={line}
        strokeWidth=".5"
        opacity=".5"
      />
      {/* stepped plinth */}
      <rect x="9" y={bot} width="82" height="6" fill={wood} stroke={line} strokeWidth=".8" />
      <rect x="6" y={bot + 6} width="88" height="7" rx="1" fill={shade} stroke={line} strokeWidth=".8" />
      <path d={`M10 ${bot + 13} h8 v4 h-8 z M82 ${bot + 13} h8 v4 h-8 z`} fill={wood} stroke={line} strokeWidth=".6" />
      {/* worn whitewash: a few grey strokes on the wood */}
      <path
        d={`M20 36 q6 -2 10 0 M66 34 q5 1 9 3 M13 ${top + len * 0.3} v6 M85 ${top + len * 0.6} v8 M22 ${bot + 9} h10 M70 ${bot + 9} h8`}
        stroke={line}
        strokeWidth=".6"
        opacity=".55"
      />
    </svg>
  );
}

/** Lanterns standing at the edges of a section of the old page, cropped by the screen like the flowers. */
export function PageLanterns({ id, side = "both" }: { id: string; side?: "start" | "end" | "both" }) {
  return (
    <div className={r.pageCandles} data-side={side} aria-hidden>
      {side !== "end" && (
        <>
          <Lantern id={`${id}a`} len={150} style={{ insetInlineStart: -14, bottom: "2%", width: 74 }} />
          <Lantern id={`${id}b`} len={96} delay={0.6} style={{ insetInlineStart: 44, bottom: "1%", width: 50 }} />
        </>
      )}
      {side !== "start" && (
        <Lantern id={`${id}c`} len={130} delay={0.3} style={{ insetInlineEnd: -12, bottom: "2%", width: 66 }} />
      )}
    </div>
  );
}
