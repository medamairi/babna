"use client";

import { useMemo, type CSSProperties } from "react";
import s from "./jasmine.module.css";
import { seeded, useOpeningTimer, type OpeningSceneProps } from "./shared";

/**
 * "Jasmin": a garland of jasmine flowers (a modern mechmoum) breathes around the monogram. On the
 * tap the flowers burst outwards and a few petals drift down over the invitation. One SVG symbol
 * reused, CSS motion only.
 */
export default function Jasmine({ state, onOpen, onDone, monogram, title }: OpeningSceneProps) {
  useOpeningTimer(state, 2300, onDone);
  const { flowers, buds, petals } = useMemo(() => layout(), []);
  return (
    <div className={s.root} data-state={state}>
      <div className={s.backdrop} />
      <button type="button" className={s.ringBtn} onClick={onOpen} disabled={state !== "closed"} aria-label={title}>
        <svg viewBox="-200 -200 400 400" className={s.ring} aria-hidden>
          <defs>
            <radialGradient id="jas-petal" cx="50%" cy="85%" r="90%">
              <stop offset="0%" style={{ stopColor: "color-mix(in oklab, var(--inv-sky) 60%, white)" }} />
              <stop offset="60%" stopColor="#fff" />
            </radialGradient>
            <symbol id="jas-flower" viewBox="-30 -30 60 60" overflow="visible">
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse
                  key={a}
                  cx="0"
                  cy="-13"
                  rx="8.5"
                  ry="14"
                  transform={`rotate(${a})`}
                  fill="url(#jas-petal)"
                  stroke="var(--inv-mid)"
                  strokeOpacity="0.55"
                  strokeWidth="0.8"
                />
              ))}
              <circle r="4" fill="var(--inv-accent)" />
              <circle r="1.6" fill="#fff" fillOpacity="0.8" />
            </symbol>
          </defs>
          <circle r="96" fill="rgb(255 255 255 / 0.55)" stroke="var(--inv-accent)" strokeOpacity="0.5" />
          <circle r="88" fill="none" stroke="var(--inv-accent)" strokeOpacity="0.3" />
          {buds.map((b, i) => (
            <g key={`b${i}`} transform={`translate(${b.x} ${b.y}) rotate(${b.r})`}>
              <g className={s.item} style={b.style}>
                <ellipse rx="4.5" ry="9" fill="#fff" stroke="var(--inv-mid)" strokeOpacity="0.6" strokeWidth="0.8" />
                <path d="M0 9 L0 15" stroke="var(--inv-mid)" strokeWidth="1.2" />
              </g>
            </g>
          ))}
          {flowers.map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.r}) scale(${f.k})`}>
              <g className={s.item} style={f.style}>
                <use href="#jas-flower" x="-30" y="-30" width="60" height="60" />
              </g>
            </g>
          ))}
          <text
            className={s.mono}
            textAnchor="middle"
            dominantBaseline="middle"
            y="4"
            fontSize={monogram.length > 3 ? 40 : 54}
          >
            {monogram}
          </text>
        </svg>
      </button>
      <div className={s.petals} aria-hidden>
        {petals.map((p, i) => (
          <span key={i} className={s.petal} style={p} />
        ))}
      </div>
    </div>
  );
}

type Vars = CSSProperties & Record<`--${string}`, string>;

function layout() {
  const rnd = seeded(5);
  const flowers: { x: number; y: number; r: number; k: number; style: Vars }[] = [];
  const buds: { x: number; y: number; r: number; style: Vars }[] = [];
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    const rad = 128 + (rnd() - 0.5) * 18;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    flowers.push({
      x: +x.toFixed(1),
      y: +y.toFixed(1),
      r: Math.round(rnd() * 72),
      k: +(0.95 + rnd() * 0.35).toFixed(2),
      style: burst(x, y, rnd, i),
    });
    const b = a + Math.PI / N;
    const br = 150 + rnd() * 10;
    buds.push({
      x: +(Math.cos(b) * br).toFixed(1),
      y: +(Math.sin(b) * br).toFixed(1),
      r: Math.round((b * 180) / Math.PI + 90),
      style: burst(Math.cos(b) * br, Math.sin(b) * br, rnd, i),
    });
  }
  const petals: Vars[] = Array.from({ length: 16 }, (_, i) => ({
    "--x": `${Math.round(rnd() * 100)}vw`,
    "--delay": `${(0.25 + rnd() * 0.7).toFixed(2)}s`,
    "--dur": `${(1.6 + rnd() * 0.8).toFixed(2)}s`,
    "--spin": `${Math.round(180 + rnd() * 360) * (i % 2 ? 1 : -1)}deg`,
    "--size": `${Math.round(10 + rnd() * 8)}px`,
  }));
  return { flowers, buds, petals };
}

function burst(x: number, y: number, rnd: () => number, i: number): Vars {
  const len = Math.hypot(x, y) || 1;
  const dist = 220 + rnd() * 160;
  return {
    "--dx": `${((x / len) * dist).toFixed(0)}px`,
    "--dy": `${((y / len) * dist).toFixed(0)}px`,
    "--rot": `${Math.round((rnd() - 0.5) * 240)}deg`,
    "--delay": `${(rnd() * 0.25).toFixed(2)}s`,
    "--idle": `${(-rnd() * 4).toFixed(2)}s`,
    "--idle-dur": `${(3.2 + (i % 4) * 0.5).toFixed(1)}s`,
  };
}
