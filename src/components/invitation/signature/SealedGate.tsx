"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./signature.module.css";

/**
 * Where the flap sits in each envelope's 1080 x 1920 frame, in percent, as printed by
 * design/signature/_generator/real/sealed_layers.py: the flap's tip [x, y], the height of its crop (the seal hangs
 * below the tip) and the seal's centre and width.
 */
const SEALED_GEO: Record<string, { tip: [number, number]; flapH: number; seal: [number, number, number] }> = {
  minuit: { tip: [50.07, 48.96], flapH: 56.88, seal: [50.04, 47.21, 30.44] },
};
const LAYERS = ["flap", "body", "card"] as const;
/** the framed card stops this far inside the screen's edges, so its gold frame is whole (as the papers below it) */
const EDGE = 6;

/**
 * Sceau de minuit (SG42, Dec 20 2026, after a Zareqia reel Mohamed shared: "I want exactly something like that"): the
 * whole screen is an ivory envelope, its pointed flap edged in gold filigree and closed by a navy wax seal. On the tap
 * the seal catches the light, the flap folds up with its seal, a navy card in a baroque gold frame rises out of the
 * pocket, comes forward and grows until its frame is the frame of the screen, where the names are written. About
 * eight seconds of CSS on Canva AI stills (cut by sealed_layers.py). As Rivage peint (iPhone memory): one still before
 * the tap, the layers decoded in the background and on screen only while it opens, no preserve-3d, nothing endless.
 */
export function Sealed({
  folder,
  playing,
  onEnd,
  card,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  card: ReactNode;
}) {
  const name = folder.split("/").pop() ?? "minuit";
  const geo = SEALED_GEO[name] ?? SEALED_GEO.minuit;
  const stage = useRef<HTMLDivElement>(null);
  // the card grows to the size of the screen (the gate), which the 9:16 stage covers
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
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
    const gate = stage.current?.parentElement;
    const r = gate?.getBoundingClientRect();
    const id0 = window.setTimeout(() => r && setBox({ w: r.width - 2 * EDGE, h: r.height - 2 * EDGE }), 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : 8000);
    return () => {
      window.clearTimeout(id0);
      window.clearTimeout(id);
    };
  }, [playing, onEnd]);
  const vars = {
    "--sld-tip-y": `${geo.tip[1]}%`,
    "--sld-flap-h": `${geo.flapH}%`,
    "--sld-seal-x": `${geo.seal[0]}%`,
    "--sld-seal-y": `${geo.seal[1]}%`,
    "--sld-seal-w": `${geo.seal[2]}%`,
    "--sld-card": `url(${folder}/card.webp)`,
  } as CSSProperties;
  /* eslint-disable @next/next/no-img-element -- photographed stills of the envelope, above the fold */
  return (
    <div ref={stage} className={s.sldStage} data-playing={playing ? "" : undefined} style={vars} aria-hidden>
      <div className={s.sldPush}>
        <img className={s.sldFull} src={`${folder}/closed.webp`} alt="" fetchPriority="high" />
      </div>
      {playing && (
        <>
          <div className={s.sldPush} data-layer="inside">
            <span className={s.sldInside} />
          </div>
          {box && (
            <div className={s.sldCard} style={{ width: box.w, height: box.h }}>
              <div className={s.sldFrame}>
                <div className={s.sldPanel}>{card}</div>
              </div>
            </div>
          )}
          <div className={s.sldPush} data-layer="body">
            <img className={s.sldFull} src={`${folder}/body.webp`} alt="" />
          </div>
          <div className={s.sldPush} data-layer="flap">
            <img className={s.sldFlap} src={`${folder}/flap.webp`} alt="" />
            <span className={s.sldGlint} />
          </div>
        </>
      )}
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * The navy card in its baroque gold frame, the first screen of the page (the opening ends on it). The frame is a
 * nine-slice of card.webp, so its corners keep their shape on every screen.
 */
export function SealedScene({ folder, card }: { folder: string; card: ReactNode }) {
  return (
    <div className={s.sldScene} style={{ "--sld-card": `url(${folder}/card.webp)` } as CSSProperties}>
      <div className={s.sldFrame}>
        <div className={s.sldPanel}>{card}</div>
      </div>
    </div>
  );
}
