import type { CSSProperties } from "react";
import r from "./rituals.module.css";

/**
 * Old candles at the edges of the Hikayetna page (Mohamed, Dec 12 2026: the lanterns removed, "add some of this
 * kind of candle"): ivory wax candles that have burnt a long evening, drips running down into the pans, on worn
 * brass candlesticks. Modelled and rendered in Blender (design/signature/_generator/candles.py) as still images;
 * the flame, its warm halo and a thin wisp of smoke are CSS, set on the wick, so they flicker. The images load
 * lazily (they sit lower on the page) and nothing else is fetched.
 */
const CANDLES = {
  // image size and the wick tip in % of the image (wicks.json written by candles.py)
  a: { w: 200, h: 554, wick: [51.5, 11.9] },
  b: { w: 220, h: 432, wick: [51.9, 14.0] },
  c: { w: 280, h: 187, wick: [51.2, 18.3] },
} as const;

type Kind = keyof typeof CANDLES;

function OldCandle({ kind, delay = 0, style }: { kind: Kind; delay?: number; style: CSSProperties }) {
  const c = CANDLES[kind];
  const vars = {
    ...style,
    aspectRatio: `${c.w} / ${c.h}`,
    "--wx": `${c.wick[0]}%`,
    "--wy": `${c.wick[1]}%`,
    "--d": `${delay}s`,
  } as CSSProperties;
  return (
    <span className={r.oldCandle} style={vars}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered still, below the fold */}
      <img src={`/signature/candles/candle-${kind}.webp`} alt="" loading="lazy" decoding="async" width={c.w} height={c.h} />
      <span className={r.flame} />
      <span className={r.smoke} />
    </span>
  );
}

/** Candles standing at the edges of a section of the old page, a little cropped by the screen. */
export function PageCandles({ side = "both" }: { side?: "start" | "end" | "both" }) {
  return (
    <div className={r.pageCandles} data-side={side} aria-hidden>
      {side !== "end" && (
        <>
          <OldCandle kind="a" style={{ insetInlineStart: -8, bottom: "1%", width: 52 }} />
          <OldCandle kind="c" delay={0.5} style={{ insetInlineStart: 26, bottom: "0.4%", width: 70 }} />
        </>
      )}
      {side !== "start" && <OldCandle kind="b" delay={0.25} style={{ insetInlineEnd: -6, bottom: "1%", width: 60 }} />}
    </div>
  );
}
