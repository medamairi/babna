"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import d from "./doors.module.css";

/**
 * Openings on a photographed object (Dec 18 2026, after invitation-digitale.tn): stills from Canva AI cut by
 * design/signature/_generator/real/photo_objects.py, animated in CSS (doors.module.css). Like the portal door,
 * the camera moves from the first frame and the whole opening lasts about eight seconds; nothing heavy loads
 * before the tap. The gate's own tap target (the transparent seal button) sits over the object.
 */

function useEnd(playing: boolean, onEnd: () => void, ms: number) {
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : ms);
    return () => window.clearTimeout(id);
  }, [playing, onEnd, ms]);
}

/**
 * Souffle les bougies: a cake with lit candles whose glow flickers. On the tap a breath sweeps over the flames, they
 * go out (the photo turns into the same cake with smoke rising from the wicks), smoke curls up, the camera comes
 * close and a warm light carries into the invitation.
 */
export function Candles({
  folder,
  flames,
  playing,
  onEnd,
}: {
  folder: string;
  flames: [number, number][];
  playing: boolean;
  onEnd: () => void;
}) {
  useEnd(playing, onEnd, 8200);
  /* eslint-disable @next/next/no-img-element -- photographed stills of the cake, above the fold */
  return (
    <div className={d.stage} data-object="candles" data-playing={playing ? "" : undefined} aria-hidden>
      <div className={d.cam}>
        <img className={d.photo} src={`${folder}/lit.webp`} alt="" fetchPriority="high" />
        <img className={`${d.photo} ${d.out}`} src={`${folder}/out.webp`} alt="" />
        {flames.map(([x, y], i) => (
          <span
            key={i}
            className={d.flame}
            style={{ left: `${x}%`, top: `${y}%`, "--i": i } as CSSProperties}
          />
        ))}
        {flames.map(([x, y], i) => (
          <span
            key={`s${i}`}
            className={d.smoke}
            style={{ left: `${x}%`, top: `${y}%`, "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <span className={d.breath} />
      <span className={d.warm} />
      <span className={d.veil} />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * Bouteille à la mer: a bottle lying on wet sand, the foam washing in and out. On the tap the camera moves to the
 * neck, the cork pops, the parchment rises out of the bottle, turns to face the guest and unrolls with the
 * invitation line on it, then fades straight onto the invitation (Dec 18: it first rolls in on a wave).
 */
export function Bottle({
  folder,
  playing,
  onEnd,
  card,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  card?: ReactNode;
}) {
  useEnd(playing, onEnd, 6900);
  /* eslint-disable @next/next/no-img-element -- photographed stills of the beach and the bottle, above the fold */
  return (
    <div className={d.stage} data-object="bottle" data-playing={playing ? "" : undefined} aria-hidden>
      <div className={d.cam}>
        <img className={d.photo} src={`${folder}/view.webp`} alt="" fetchPriority="high" />
        <span className={d.foam} />
        <div className={d.bottle}>
          <img src={`${folder}/bottle.webp`} alt="" fetchPriority="high" />
          <img className={d.cork} src={`${folder}/cork.webp`} alt="" fetchPriority="high" />
          <span className={d.spray} />
        </div>
      </div>
      <div className={d.scroll}>
        <img src={`${folder}/scroll.webp`} alt="" />
        {card && <div className={d.scrollCard}>{card}</div>}
      </div>
      <span className={d.veil} />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/** Balloons tied to the knob of a portal door (folder/balloons.webp, full stage): they bob, then float away. */
export function PortalBalloons({ folder, playing }: { folder: string; playing: boolean }) {
  return (
    <div className={d.balloonsWrap} data-playing={playing ? "" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-cut balloons over the door, above the fold */}
      <img className={d.balloons} src={`${folder}/balloons.webp`} alt="" fetchPriority="high" />
    </div>
  );
}
