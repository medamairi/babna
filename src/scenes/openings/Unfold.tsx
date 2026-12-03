"use client";

import s from "./unfold.module.css";
import { useOpeningTimer, type OpeningSceneProps } from "./shared";

/**
 * "Carte pliée": a card folded in three, its cover showing the monogram. On the tap the top panel
 * unfolds, then the bottom one, revealing "save the date", the names and the date, before the card
 * grows into the invitation. CSS 3D transforms only.
 */
export default function Unfold({ state, onOpen, onDone, monogram, title, date, labels }: OpeningSceneProps) {
  useOpeningTimer(state, 2700, onDone);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.backdrop} />
      <div className={s.stage}>
        <button type="button" className={s.tilt} onClick={onOpen} disabled={state !== "closed"} aria-label={title}>
          <div className={s.card}>
            <div className={s.panel} data-panel="top">
              <div className={s.face} data-face="in">
                <span className={s.ornament} />
                <span className={s.kicker}>{labels.saveTheDate}</span>
              </div>
              <div className={s.face} data-face="out">
                <span className={s.frame} />
                <span className={s.mono}>{monogram}</span>
                <span className={s.ornament} />
              </div>
            </div>
            <div className={s.panel} data-panel="middle">
              <div className={s.face} data-face="in">
                <span className={s.title}>{title}</span>
              </div>
            </div>
            <div className={s.panel} data-panel="bottom">
              <div className={s.face} data-face="in">
                {date && <span className={s.date}>{date}</span>}
                <span className={s.ornament} />
              </div>
              <div className={s.face} data-face="out" />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
