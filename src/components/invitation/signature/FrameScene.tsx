import type { ReactNode } from "react";
import s from "./signature.module.css";

/**
 * The gilt frame of the "Cadre de musée" template (Dec 13 2026, realism brief): one photograph of a carved gilt
 * frame on a gallery wall (Canva AI photo), its window cut out and the wall extended to a phone's height in
 * design/signature/_generator/musee_assets.py. Closed, the frame holds the couple's photo on an ivory mat. On the
 * tap the camera walks up to the frame, the photo dissolves into the printed card with the names and the camera
 * steps back while a brass museum plaque with the date and place lights up under the frame. The open state is
 * also the first screen of the page. Positions are in percent of the photo (1536 x 2900).
 */
export function FrameScene({
  folder,
  phase,
  card,
  plaque,
  photo,
}: {
  folder: string;
  phase: "closed" | "opening" | "open";
  /** Names printed on the card inside the frame. */
  card: ReactNode;
  /** Date and place engraved on the brass plaque. */
  plaque?: ReactNode;
  /** The couple's photo shown in the frame before the opening. */
  photo?: string;
}) {
  return (
    <div className={s.frmStage} data-phase={phase} aria-hidden={phase !== "open"}>
      <div className={s.frmBox}>
        <div className={s.frmWindow}>
          <div className={s.frmCard}>{card}</div>
          {phase !== "open" && photo && (
            <div className={s.frmPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element -- photo print inside the mat */}
              <img src={photo} alt="" fetchPriority="high" />
            </div>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- photographed frame, window cut out */}
        <img className={s.frmFrame} src={`${folder}/frame.webp`} alt="" fetchPriority="high" />
        {plaque && <div className={s.frmPlaque}>{plaque}</div>}
      </div>
    </div>
  );
}
