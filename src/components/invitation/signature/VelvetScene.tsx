import type { ReactNode } from "react";
import s from "./signature.module.css";

/**
 * The velvet envelope of the "Velours" template (Dec 13 2026, realism brief): two photographs of the same
 * object, closed (gold wax seal) and open (blank deckled card inside), cut into layers in
 * design/signature/_generator/velours_assets.py. On the tap the camera pushes in on the seal, the seal cracks
 * in two, the scene dissolves to the open envelope and the card rises out of the velvet pocket with the
 * couple's names printed on it. The open state, card risen, is also the first screen of the page, so the end
 * of the opening and the page meet without a cut. All the positions are in percent of the photo (1536 x 2720).
 */
export function VelvetScene({
  folder,
  phase,
  card,
  eager = true,
  inside = true,
}: {
  folder: string;
  phase: "closed" | "opening" | "open";
  /** What is printed on the card: names, date, place. */
  card: ReactNode;
  eager?: boolean;
  /** False while the closed envelope is still loading: the open one waits its turn. */
  inside?: boolean;
}) {
  const load = eager ? "eager" : "lazy";
  return (
    <div className={s.velStage} data-phase={phase} aria-hidden={phase !== "open"}>
      <div className={s.velBox}>
        {/* eslint-disable @next/next/no-img-element -- photographed layers, sized in percent of the photo */}
        {phase !== "open" && (
          <div className={s.velClosed}>
            <img src={`${folder}/closed.webp`} alt="" fetchPriority="high" />
            <img className={s.velSealL} src={`${folder}/seal-l.webp`} alt="" />
            <img className={s.velSealR} src={`${folder}/seal-r.webp`} alt="" />
          </div>
        )}
        <div className={s.velOpen}>
          {inside && <img src={`${folder}/open.webp`} alt="" loading={load} />}
          <div className={s.velCard}>
            {inside && <img src={`${folder}/card.webp`} alt="" loading={load} />}
            <div className={s.velPrint}>{card}</div>
          </div>
          {inside && <img className={s.velPocket} src={`${folder}/pocket.webp`} alt="" loading={load} />}
        </div>
        {/* eslint-enable @next/next/no-img-element */}
      </div>
    </div>
  );
}
