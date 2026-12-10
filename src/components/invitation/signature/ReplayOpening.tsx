"use client";

import s from "./signature.module.css";

/** Event the Signature gate listens to: close the card again and play the opening once more. */
export const REPLAY_EVENT = "babna:replay-opening";

/** "Revoir l'ouverture" at the end of the page (a Far7a idea): guests like to show the opening to others. */
export function ReplayOpening({ label }: { label: string }) {
  return (
    <button
      type="button"
      className={s.replay}
      onClick={() => {
        window.scrollTo({ top: 0 });
        window.dispatchEvent(new Event(REPLAY_EVENT));
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
