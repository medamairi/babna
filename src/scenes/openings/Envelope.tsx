"use client";

import { useMemo } from "react";
import s from "./envelope.module.css";
import { seeded, useOpeningTimer, type OpeningSceneProps } from "./shared";

/**
 * "Enveloppe & cachet": an ivory envelope closed by a wax seal with the couple's initials. Tapping
 * the seal cracks it, the flap lifts, the card rises with the names and date, then fades into the
 * invitation. HTML + CSS + one SVG, no library.
 */
export default function Envelope({ state, onOpen, onDone, monogram, title, date, labels }: OpeningSceneProps) {
  useOpeningTimer(state, 2800, onDone);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.backdrop} />
      <div className={s.stage}>
        <div className={s.env}>
          <div className={s.back} />
          <div className={s.card}>
            <span className={s.cardFrame} />
            <span className={s.cardMono}>{monogram}</span>
            <span className={s.cardTitle}>{title}</span>
            {date && <span className={s.cardDate}>{date}</span>}
          </div>
          <div className={s.front}>
            <svg viewBox="0 0 100 70" preserveAspectRatio="none" className={s.folds} aria-hidden>
              <path d="M0 70 L46 37 M100 70 L54 37" />
            </svg>
          </div>
          <div className={s.flapWrap}>
            <div className={s.flap} />
          </div>
          <button
            type="button"
            className={s.seal}
            onClick={onOpen}
            aria-label={labels.seal}
            disabled={state !== "closed"}
          >
            <span className={s.half} data-half="a">
              <Wax monogram={monogram} />
            </span>
            <span className={s.half} data-half="b">
              <Wax monogram={monogram} />
            </span>
          </button>
        </div>
        <p className={s.hint}>{labels.seal}</p>
      </div>
    </div>
  );
}

function Wax({ monogram }: { monogram: string }) {
  // Irregular wax edge, drawn once (deterministic so server and browser match).
  const d = useMemo(() => {
    const rnd = seeded(11);
    const pts: string[] = [];
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 45 + Math.sin(a * 5) * 1.6 + (rnd() - 0.5) * 3.2;
      pts.push(`${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`);
    }
    return `M${pts.join(" L")}Z`;
  }, []);
  const small = monogram.length > 3;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <radialGradient id="wax" cx="38%" cy="32%" r="75%">
          <stop offset="0%" style={{ stopColor: "color-mix(in oklab, var(--inv-accent) 65%, white)" }} />
          <stop offset="55%" style={{ stopColor: "var(--inv-accent)" }} />
          <stop offset="100%" style={{ stopColor: "var(--inv-deep)" }} />
        </radialGradient>
      </defs>
      <path d={d} fill="url(#wax)" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="var(--inv-deep)" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={small ? 17 : 24}
        fill="#fff"
        fillOpacity="0.92"
        style={{ fontFamily: "var(--inv-heading)" }}
      >
        {monogram}
      </text>
    </svg>
  );
}
