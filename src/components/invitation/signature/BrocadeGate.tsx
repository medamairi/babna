"use client";

import { useEffect, type ReactNode } from "react";

const FLAPS = ["l", "r", "b", "t"] as const;
import s from "./signature.module.css";

/**
 * Brocart d'or (SG38, Dec 19 2026, after Webgency's reel that Mohamed shared): the whole screen is a closed envelope of
 * embroidered brocade, sealed with the couple's wax seal. On the tap the wax cracks, the four flaps fold out past the
 * edges of the screen in 3D while the camera moves in, a gold light blooms from inside and settles into the scene the
 * page opens on: an arch over a misty lake with two swans, the names written in its sky. About eight seconds of CSS on
 * still photos (Canva AI, cut by design/signature/_generator/real/brocade_layers.py); nothing heavy before the tap.
 * iPhone Safari ran out of memory on the first version (Dec 19): before the tap the envelope is now a single still, and
 * the four cropped flaps are only decoded in the background and put on screen on the tap. Slowed to about ten seconds
 * the same evening at Mohamed's request.
 */
export function Brocade({
  folder,
  playing,
  onEnd,
  sealSrc,
  monogram,
  card,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  sealSrc: string;
  monogram: string;
  card: ReactNode;
}) {
  useEffect(() => {
    // ready in the cache before the tap, so the flaps replace the still without a blank frame
    const id = window.setTimeout(() => {
      for (const k of FLAPS) {
        const img = new Image();
        img.src = `${folder}/flap-${k}.webp`;
        img.decode().catch(() => {});
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [folder]);
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : 10200);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  /* eslint-disable @next/next/no-img-element -- photographed stills of the envelope, above the fold */
  return (
    <div className={s.brcStage} data-playing={playing ? "" : undefined} aria-hidden>
      {/* the scene waits under the envelope; it is not fetched before the tap */}
      {playing && <BrocadeScene folder={folder} card={card} landing />}
      <span className={s.brcGlow} />
      <div className={s.brcEnv}>
        <img className={s.brcClosed} src={`${folder}/closed.webp`} alt="" fetchPriority="high" />
        {/* the four flaps together are the closed envelope; on screen only while it opens */}
        {playing &&
          FLAPS.map((k) => (
            <img key={k} className={s.brcFlap} data-flap={k} src={`${folder}/flap-${k}.webp`} alt="" />
          ))}
        <span className={s.brcSeal}>
          {(["a", "b"] as const).map((h) => (
            <span key={h} className={s.brcHalf} data-half={h}>
              <img src={sealSrc} alt="" fetchPriority="high" />
              <span className={s.mono}>{monogram}</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * The scene the envelope opens onto, also the first screen of the page: the arch and the lake full bleed, the mist
 * drifting, the names in the sky of the arch. `landing` plays the camera settling and the text arriving (inside the
 * opening); on the page it is still.
 */
export function BrocadeScene({ folder, card, landing = false }: { folder: string; card: ReactNode; landing?: boolean }) {
  return (
    <div className={s.brcScene} data-landing={landing ? "" : undefined}>
      <div className={s.brcView} style={{ backgroundImage: `url(${folder}/view.webp)` }} aria-hidden />
      <span className={s.brcMist} aria-hidden />
      <span className={s.brcHaze} aria-hidden />
      <div className={s.brcCard}>{card}</div>
    </div>
  );
}
