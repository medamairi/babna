"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import s from "./signature.module.css";

/**
 * Where the pointed flap and the ribbon sit in each palette's 1080 x 1920 frame, in percent, as printed by
 * design/signature/_generator/real/painted_layers.py: the flap's tip [x, y] and height of its crop, and the ribbon's
 * box [left, top, width, height] (ribbon.webp is cropped to it).
 */
const PAINTED_GEO: Record<string, { tip: [number, number]; flapH: number; ribbon: [number, number, number, number] }> =
  {
    matin: { tip: [49.26, 28.39], flapH: 28.8, ribbon: [19.44, 0, 59.26, 100] },
    soleil: { tip: [49.26, 28.39], flapH: 28.8, ribbon: [20, 0, 59.72, 100] },
    nuit: { tip: [50.28, 42.19], flapH: 42.6, ribbon: [0, 28.7, 100, 37.4] },
  };
/** The ivory panel of each painted frame (view.webp): its centre [x, y] and width, in percent of the frame. */
const PANEL: Record<string, [number, number, number]> = {
  matin: [50, 45.5, 64],
  soleil: [50, 45.5, 64],
  nuit: [52.4, 48, 52],
};
const LAYERS = ["body", "flap", "ribbon", "view"] as const;

/**
 * Rivage peint (SG39, Dec 20 2026, after an Instagram reel Mohamed shared): the whole screen is an envelope painted
 * in oil, a Mediterranean coast, tied with a satin ribbon and a sprig of jasmine. On the tap the bow loosens and the
 * ribbon slides away, the pointed flap folds up, a card rises out of the pocket and the camera moves into it while the
 * painted frame settles around the names. About nine seconds of CSS on still pictures (Canva AI, cut by
 * design/signature/_generator/real/painted_layers.py). As Brocart d'or (iPhone memory): one still before the tap, the
 * layers decoded in the background and on screen only while it opens, no preserve-3d, nothing endless.
 */
export function Painted({
  folder,
  playing,
  onEnd,
  inside,
  card,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  inside?: string;
  card: ReactNode;
}) {
  const name = folder.split("/").pop() ?? "matin";
  const geo = PAINTED_GEO[name] ?? PAINTED_GEO.matin;
  useEffect(() => {
    const id = window.setTimeout(() => {
      for (const k of LAYERS) {
        const img = new Image();
        img.src = `${folder}/${k}.webp`;
        img.decode().catch(() => {});
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [folder]);
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : 9800);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  const [rl, rt, rw, rh] = geo.ribbon;
  const vars = {
    "--pnt-tip-x": `${geo.tip[0]}%`,
    "--pnt-tip-y": `${geo.tip[1]}%`,
    "--pnt-flap-h": `${geo.flapH}%`,
    "--pnt-inside": inside ?? "#1f4763",
  } as CSSProperties;
  /* eslint-disable @next/next/no-img-element -- painted stills of the envelope, above the fold */
  return (
    <div className={s.pntStage} data-playing={playing ? "" : undefined} style={vars} aria-hidden>
      {playing && <PaintedScene folder={folder} card={card} landing />}
      <div className={s.pntEnv}>
        <img className={s.pntClosed} src={`${folder}/closed.webp`} alt="" fetchPriority="high" />
        {playing && (
          <>
            <span className={s.pntInside} />
            <div className={s.pntCard}>
              {/* the same card the painted frame then shows (names, date, place), not a monogram */}
              <div className={`${s.pntPanel} ${s.pntCardFace}`}>{card}</div>
            </div>
            <img className={s.pntBody} src={`${folder}/body.webp`} alt="" />
            <img className={s.pntFlap} src={`${folder}/flap.webp`} alt="" />
            <img
              className={s.pntRibbon}
              src={`${folder}/ribbon.webp`}
              alt=""
              style={{ left: `${rl}%`, top: `${rt}%`, width: `${rw}%`, height: `${rh}%` }}
            />
          </>
        )}
      </div>
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * The painted frame the envelope opens onto, also the first screen of the page: an ivory panel in the middle of the
 * painting (sky, villa, sea, jasmine and oleander) carrying the names. `landing` plays the camera settling and the
 * text arriving (inside the opening); on the page it is still.
 */
export function PaintedScene({
  folder,
  card,
  landing = false,
}: {
  folder: string;
  card: ReactNode;
  landing?: boolean;
}) {
  const [px, py, pw] = PANEL[folder.split("/").pop() ?? "matin"] ?? PANEL.matin;
  const vars = {
    "--pnt-panel-dx": `${px - 50}`,
    "--pnt-panel-y": `${py}%`,
    "--pnt-panel-w": `${pw}%`,
    "--pnt-panel-k": `${(pw * 0.6) / 64}`,
  } as CSSProperties;
  return (
    <div className={s.pntScene} data-landing={landing ? "" : undefined} style={vars}>
      <div className={s.pntView} style={{ backgroundImage: `url(${folder}/view.webp)` }} aria-hidden />
      <div className={s.pntPanel}>{card}</div>
    </div>
  );
}
