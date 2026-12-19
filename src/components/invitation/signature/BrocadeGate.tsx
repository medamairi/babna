"use client";

import { useEffect, type ReactNode } from "react";
import s from "./signature.module.css";

/**
 * Brocart d'or (SG38, Dec 19 2026, after Webgency's reel that Mohamed shared): the whole screen is a closed envelope of
 * embroidered brocade, sealed with the couple's wax seal. On the tap the wax cracks, the four flaps fold out past the
 * edges of the screen in 3D while the camera moves in, a gold light blooms from inside and settles into the scene the
 * page opens on: an arch over a misty lake with two swans, the names written in its sky. About eight seconds of CSS on
 * still photos (Canva AI, cut by design/signature/_generator/real/brocade_layers.py); nothing heavy before the tap.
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
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : 8200);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  /* eslint-disable @next/next/no-img-element -- photographed stills of the envelope, above the fold */
  return (
    <div className={s.brcStage} data-playing={playing ? "" : undefined} aria-hidden>
      {/* the scene waits under the envelope; it is not fetched before the tap */}
      {playing && <BrocadeScene folder={folder} card={card} landing />}
      <span className={s.brcGlow} />
      <div className={s.brcEnv}>
        {/* the four flaps together are the closed envelope (closed.webp stays for thumbnails and the editor) */}
        {(["l", "r", "b", "t"] as const).map((k) => (
          <img
            key={k}
            className={s.brcFlap}
            data-flap={k}
            src={`${folder}/flap-${k}.webp`}
            alt=""
            fetchPriority="high"
          />
        ))}
        <span className={s.brcSheen} />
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
