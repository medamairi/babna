import type { ReactNode } from "react";
import s from "./signature.module.css";

/**
 * Flat-lay photo templates (Dec 13 2026, realism brief): one photograph, seen from above, of a blank deckled card
 * styled on a surface (Marbre et feuille d'or: white marble, gold leaf, ranunculus), Canva AI photo. The names
 * are printed on the card in gold foil. Closed, a sheet of vellum lies over the card, the print showing faintly
 * through it (no wax seal: Mohamed, Dec 13). On the tap the camera moves in, the vellum slides off the card and the
 * camera settles back. Positions are in percent of the photo (1536 x 2720); `area` is
 * the printable part of the card, inside its deckled edge.
 */
export function VellumScene({
  folder,
  phase,
  card,
  area,
}: {
  folder: string;
  phase: "closed" | "opening" | "open";
  card: ReactNode;
  /** Printable area of the card in percent of the photo: left, top, width, height. */
  area: [number, number, number, number];
}) {
  const [left, top, width, height] = area;
  const box = { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` };
  return (
    <div className={s.velStage} data-phase={phase} aria-hidden={phase !== "open"}>
      <div className={`${s.velBox} ${s.vlmBox}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- photographed scene, layers in percent of the photo */}
        <img className={s.vlmScene} src={`${folder}/scene.webp`} alt="" fetchPriority="high" />
        <div className={s.vlmPrint} style={box}>
          {card}
        </div>
        {phase !== "open" && (
          <div className={s.vlmSheet} style={box} />
        )}
      </div>
    </div>
  );
}
