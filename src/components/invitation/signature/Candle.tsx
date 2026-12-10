import type { CSSProperties } from "react";
import r from "./rituals.module.css";

/**
 * A lit ivory candle on a small brass dish, drawn in SVG (Hikayetna, Dec 10 2026: "an old paper of book with
 * candles on the edges"). The flame flickers and its warm halo breathes in CSS; nothing loads.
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
  const h = 46 + len + 22;
  const top = 46;
  return (
    <svg
      className={`${r.candle} ${className ?? ""}`}
      viewBox={`0 0 60 ${h}`}
      style={{ "--cd": `${delay}s`, aspectRatio: `60 / ${h}`, ...style } as CSSProperties}
      aria-hidden
    >
      <defs>
        <radialGradient id={`${id}h`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFE7B0" stopOpacity=".85" />
          <stop offset=".45" stopColor="#FFD58A" stopOpacity=".28" />
          <stop offset="1" stopColor="#FFD58A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}f`} cx="50%" cy="72%" r="62%">
          <stop offset="0" stopColor="#FFFFF4" />
          <stop offset=".35" stopColor="#FFE9A6" />
          <stop offset=".7" stopColor="#F7A83E" />
          <stop offset="1" stopColor="#D9621F" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#E3D3B6" />
          <stop offset=".3" stopColor="#FBF4E6" />
          <stop offset=".55" stopColor="#FFFDF7" />
          <stop offset="1" stopColor="#D9C7A6" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1">
          <stop offset="0" stopColor="var(--sg-gold-1)" />
          <stop offset=".45" stopColor="var(--sg-gold-3)" />
          <stop offset="1" stopColor="var(--sg-gold-1)" />
        </linearGradient>
      </defs>
      <circle className={r.halo} cx="30" cy="30" r="30" fill={`url(#${id}h)`} />
      {/* wax, with the soft glow of the flame on its top and one drip */}
      <rect x="19" y={top} width="22" height={len} rx="2" fill={`url(#${id}w)`} />
      <ellipse cx="30" cy={top + 1} rx="11" ry="2.6" fill="#FFF8E8" />
      <path
        d={`M36 ${top + 1} q2.6 0 2.6 4 v${Math.round(len * 0.22)} q0 3 -1.6 3 q-1.6 0 -1.6 -3 v-${Math.round(len * 0.18)} z`}
        fill="#FBF2E0"
      />
      <ellipse cx="30" cy={top + 3} rx="10" ry="6" fill="#FFD58A" opacity=".22" />
      {/* wick and flame */}
      <path d={`M30 ${top + 1} v-7`} stroke="#3B2A1C" strokeWidth="1.3" strokeLinecap="round" />
      <g className={r.flame}>
        <path d="M30 14 C35.5 24 37 31 30 41 C23 31 24.5 24 30 14 Z" fill={`url(#${id}f)`} />
        <ellipse cx="30" cy="37" rx="2.1" ry="3.4" fill="#9CB8D9" opacity=".55" />
      </g>
      {/* brass dish */}
      <ellipse cx="30" cy={top + len + 3} rx="20" ry="5" fill={`url(#${id}b)`} />
      <path d={`M14 ${top + len + 5} q16 9 32 0 l-3 8 q-13 6 -26 0 z`} fill={`url(#${id}b)`} />
      <ellipse cx="30" cy={top + len + 15} rx="15" ry="3.2" fill="var(--sg-gold-1)" opacity=".85" />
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
          {side === "end" && (
            <Candle id={`${id}d`} len={78} delay={0.9} style={{ insetInlineEnd: 24, bottom: "1%" }} />
          )}
        </>
      )}
    </div>
  );
}
