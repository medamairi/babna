"use client";

import { useMemo, type CSSProperties } from "react";
import s from "./grid.module.css";
import { seeded, useOpeningTimer, type OpeningSceneProps } from "./shared";

const COLS = 6;
const ROWS = 12;

type Vars = CSSProperties & Record<`--${string}`, string>;

/**
 * "Grille": a clean grid of light tiles in the palette, for conferences and corporate events. On the
 * tap the tiles flip away in a wave from the centre and reveal the invitation. CSS grid + transforms.
 */
export default function Grid({ state, onOpen, onDone, monogram, title }: OpeningSceneProps) {
  useOpeningTimer(state, 2000, onDone);
  const tiles = useMemo(() => {
    const rnd = seeded(17);
    const tones = [
      "var(--inv-light)",
      "color-mix(in oklab, var(--inv-sky) 35%, var(--inv-light))",
      "color-mix(in oklab, var(--inv-sky) 70%, var(--inv-light))",
      "color-mix(in oklab, var(--inv-mid) 45%, var(--inv-light))",
    ];
    const cx = (COLS - 1) / 2;
    const cy = ROWS * 0.4;
    return Array.from({ length: COLS * ROWS }, (_, i) => {
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      const dist = Math.hypot((x - cx) * 1.1, y - cy);
      const mark = rnd() < 0.12 ? (rnd() < 0.5 ? "line" : "dot") : undefined;
      return {
        mark,
        style: {
          background: tones[Math.floor(rnd() * tones.length)],
          "--d": `${(dist * 0.065).toFixed(3)}s`,
          "--w": `${((x + y) * 0.12).toFixed(2)}s`,
        } as Vars,
      };
    });
  }, []);

  return (
    <div className={s.root} data-state={state}>
      <div className={s.grid}>
        {tiles.map((t, i) => (
          <span key={i} className={s.tile} style={t.style} data-mark={t.mark} />
        ))}
      </div>
      <button type="button" className={s.mono} onClick={onOpen} disabled={state !== "closed"} aria-label={title}>
        {monogram}
      </button>
    </div>
  );
}
