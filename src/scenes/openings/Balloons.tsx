"use client";

import type { CSSProperties } from "react";
import s from "./balloons.module.css";
import { useOpeningTimer, type OpeningSceneProps } from "./shared";

type Vars = CSSProperties & Record<`--${string}`, string>;

// x/y: centre of the balloon in % of the screen; k: size; c: palette colour.
const BALLOONS: { x: number; y: number; k: number; c: string; d: number }[] = [
  { x: 24, y: 24, k: 1.05, c: "var(--inv-accent)", d: 0.0 },
  { x: 50, y: 15, k: 0.85, c: "var(--inv-mid)", d: 0.18 },
  { x: 77, y: 23, k: 1.1, c: "var(--inv-deep)", d: 0.08 },
  { x: 13, y: 44, k: 0.8, c: "var(--inv-sky)", d: 0.3 },
  { x: 87, y: 44, k: 0.9, c: "var(--inv-accent)", d: 0.22 },
  { x: 30, y: 58, k: 0.95, c: "var(--inv-mid)", d: 0.12 },
  { x: 70, y: 58, k: 1.0, c: "var(--inv-sky)", d: 0.05 },
  { x: 62, y: 33, k: 0.6, c: "var(--inv-light)", d: 0.35 },
  { x: 38, y: 34, k: 0.65, c: "var(--inv-deep)", d: 0.26 },
];

/**
 * "Ballons": a bunch of glossy balloons in the palette floats around the name. On the tap they let
 * go and fly up and away, uncovering the invitation. Inline SVG, CSS motion.
 */
export default function Balloons({ state, onOpen, onDone, monogram, title }: OpeningSceneProps) {
  useOpeningTimer(state, 2400, onDone);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.backdrop} />
      <svg width="0" height="0" className={s.defs} aria-hidden>
        <defs>
          <radialGradient id="bal-shine" cx="32%" cy="28%" r="45%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bal-shade" cx="35%" cy="30%" r="80%">
            <stop offset="60%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.16" />
          </radialGradient>
        </defs>
      </svg>
      {BALLOONS.map((b, i) => (
        <div
          key={i}
          className={s.balloon}
          style={
            {
              left: `${b.x}%`,
              top: `${b.y}%`,
              "--k": String(b.k),
              "--c": b.c,
              "--delay": `${b.d}s`,
              "--bob": `${(2.6 + (i % 4) * 0.45).toFixed(2)}s`,
              "--sway": `${i % 2 ? 26 : -26}px`,
            } as Vars
          }
        >
          <div className={s.fly}>
            <svg viewBox="-50 -58 100 190" className={s.svg} aria-hidden>
              <path
                d="M0 66 C -6 80, 6 92, 0 104 S -6 122, 2 132"
                fill="none"
                stroke="var(--inv-deep)"
                strokeOpacity="0.35"
                strokeWidth="1.4"
              />
              <path d="M-5 64 L5 64 L0 57 Z" style={{ fill: "var(--c)" }} />
              <path
                d="M0 -56 C 30 -56, 44 -30, 44 -6 C 44 24, 22 50, 0 58 C -22 50, -44 24, -44 -6 C -44 -30, -30 -56, 0 -56 Z"
                style={{ fill: "var(--c)" }}
                stroke="rgb(0 0 0 / 0.06)"
              />
              <path
                d="M0 -56 C 30 -56, 44 -30, 44 -6 C 44 24, 22 50, 0 58 C -22 50, -44 24, -44 -6 C -44 -30, -30 -56, 0 -56 Z"
                fill="url(#bal-shade)"
              />
              <ellipse cx="-16" cy="-28" rx="13" ry="19" transform="rotate(-24 -16 -28)" fill="url(#bal-shine)" />
            </svg>
          </div>
        </div>
      ))}
      <button type="button" className={s.mono} onClick={onOpen} disabled={state !== "closed"} aria-label={title}>
        {monogram}
      </button>
    </div>
  );
}
