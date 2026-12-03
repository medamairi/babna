"use client";

import s from "./veil.module.css";
import { useOpeningTimer, type OpeningSceneProps } from "./shared";

/**
 * "Voile": two sheer veils hang from a fine gold rod. On the tap they part to the sides in soft
 * folds while light opens between them. Pure CSS gradients, no image.
 */
export default function Veil({ state, onDone, monogram }: OpeningSceneProps) {
  useOpeningTimer(state, 2300, onDone);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.glow} />
      {(["start", "end"] as const).map((side) => (
        <div key={side} className={s.side} data-side={side}>
          <div className={s.sheer} />
          <div className={s.silk} />
        </div>
      ))}
      <div className={s.valance} />
      <div className={s.rod} />
      <div className={s.mono}>{monogram}</div>
    </div>
  );
}
