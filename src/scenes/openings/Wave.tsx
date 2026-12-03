"use client";

import s from "./wave.module.css";
import { useOpeningTimer, type OpeningSceneProps } from "./shared";

// One wave period is 800 units; the path covers two so a -50% loop is seamless.
const crest = (y: number, a: number) =>
  `M0 ${y} C 200 ${y - a}, 200 ${y + a}, 400 ${y} S 600 ${y - a}, 800 ${y} S 1000 ${y + a}, 1200 ${y} S 1400 ${y - a}, 1600 ${y}`;
const body = (y: number, a: number) => `${crest(y, a)} L1600 1000 L0 1000 Z`;

/**
 * "Vague": a calm lagoon at the bottom of the screen, the monogram in the morning sky. On the tap
 * the sea swells up over the screen, then washes back down and leaves the invitation behind.
 * Three SVG layers moved with CSS transforms.
 */
export default function Wave({ state, onOpen, onDone, monogram, title }: OpeningSceneProps) {
  useOpeningTimer(state, 2400, onDone);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.sky} />
      <button type="button" className={s.sun} onClick={onOpen} disabled={state !== "closed"} aria-label={title}>
        <span>{monogram}</span>
      </button>
      {(["back", "mid", "front"] as const).map((layer, i) => (
        <div key={layer} className={s.layer} data-layer={layer}>
          <div className={s.bob}>
            <svg viewBox="0 0 1600 1000" preserveAspectRatio="none" className={s.drift} aria-hidden>
              <defs>
                <linearGradient id={`wave-${layer}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--water) 55%, white)" }} />
                  <stop offset="0.12" style={{ stopColor: "var(--water)" }} />
                  <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--water) 80%, var(--inv-deep))" }} />
                </linearGradient>
              </defs>
              <path d={body(40, 26 - i * 5)} fill={`url(#wave-${layer})`} />
              <path d={crest(40, 26 - i * 5)} className={s.foam} />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}
