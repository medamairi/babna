import type { CSSProperties } from "react";
import s from "./signature.module.css";

/**
 * Scenes drawn in gold line behind the reveal card (Dec 11 2026), for templates whose theme is a drawing rather
 * than a picture: Fil d'or stands in the medina doorway its opening draws; Nuit du henné sits in henna lace.
 * Pure SVG, a few kilobytes, traced in once like the ornaments.
 */
export function RevealArt({ kind }: { kind: "door" | "harqus" }) {
  return (
    <svg
      data-rv
      className={s.revealArt}
      data-kind={kind}
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      aria-hidden
    >
      {kind === "door" ? <Doorway /> : <HennaLace />}
    </svg>
  );
}

const d = (s0: number): CSSProperties => ({ "--d": `${s0}s` }) as CSSProperties;

/** The medina doorway around the card: a double arch studded with nails, nailed jambs, a lintel and a sill,
 *  with the soft light of the open door inside. */
function Doorway() {
  const cx = 195;
  const cy = 300;
  const R = 186;
  const studs = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI + (i / 16) * Math.PI;
    return {
      x: Math.round((cx + (R + 9) * Math.cos(a)) * 10) / 10,
      y: Math.round((cy + (R + 9) * Math.sin(a)) * 10) / 10,
      big: i === 8,
    };
  });
  const jamb = Array.from({ length: 22 }, (_, i) => 316 + i * 24);
  return (
    <>
      <defs>
        <radialGradient id="revealDoorLight" cx="50%" cy="48%" r="58%">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".6" stopColor="#fffaf0" stopOpacity=".7" />
          <stop offset="1" stopColor="var(--sg-gold-3)" stopOpacity=".35" />
        </radialGradient>
      </defs>
      <path
        d={`M${cx - R} 844 V${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} V844 Z`}
        fill="url(#revealDoorLight)"
        stroke="none"
      />
      <path
        pathLength={1}
        style={d(0)}
        strokeWidth="1.6"
        d={`M${cx - R - 18} 844 V${cy} A${R + 18} ${R + 18} 0 0 1 ${cx + R + 18} ${cy} V844`}
      />
      <path
        pathLength={1}
        style={d(0.3)}
        strokeWidth="0.8"
        d={`M${cx - R} 844 V${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} V844`}
      />
      <path pathLength={1} style={d(0.2)} strokeWidth="0.8" d="M0 70 H390 M0 78 H390" />
      <path pathLength={1} style={d(0.5)} strokeWidth="1.2" d="M0 826 H390" />
      {studs.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={p.big ? 3.6 : 2.2}
          fill="currentColor"
          stroke="none"
          className={s.revealDot}
          style={d(0.6 + i * 0.04)}
        />
      ))}
      {jamb.map((y, i) => (
        <g key={y} className={s.revealDot} style={d(1 + i * 0.03)}>
          <circle cx={cx - R - 9} cy={y} r="2" fill="currentColor" stroke="none" />
          <circle cx={cx + R + 9} cy={y} r="2" fill="currentColor" stroke="none" />
        </g>
      ))}
      {Array.from({ length: 25 }, (_, i) => (
        <circle
          key={`l${i}`}
          cx={8 + i * 15.6}
          cy="74"
          r="1.6"
          fill="currentColor"
          stroke="none"
          className={s.revealDot}
          style={d(0.4 + i * 0.02)}
        />
      ))}
    </>
  );
}

/** One corner of henna lace (harqus): scalloped quarter rings with dots, a paisley, little five-dot flowers and a
 *  trailing vine, drawn for the top-left corner and mirrored to the others. */
function Corner() {
  const ring = (r: number, n: number, k: number) => {
    let p = `M0 ${r}`;
    for (let i = 0; i < n; i++) {
      const a1 = (Math.PI / 2) * ((i + 1) / n);
      const am = (Math.PI / 2) * ((i + 0.5) / n);
      const x1 = r * Math.sin(a1);
      const y1 = r * Math.cos(a1);
      const xm = (r + k) * Math.sin(am);
      const ym = (r + k) * Math.cos(am);
      p += ` Q${xm.toFixed(1)} ${ym.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return p;
  };
  const dots = (r: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (Math.PI / 2) * (i / n);
      return { x: r * Math.sin(a), y: r * Math.cos(a) };
    });
  const flower = (x: number, y: number, r: number, key: string) => (
    <g key={key}>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <circle key={i} cx={x + r * Math.cos(a)} cy={y + r * Math.sin(a)} r={r * 0.55} strokeWidth=".7" />;
      })}
      <circle cx={x} cy={y} r={r * 0.35} fill="currentColor" stroke="none" />
    </g>
  );
  return (
    <>
      <path pathLength={1} style={d(0)} strokeWidth="1.1" d={ring(64, 6, 16)} />
      <path pathLength={1} style={d(0.25)} strokeWidth="0.8" d={ring(92, 9, 10)} />
      <path pathLength={1} style={d(0.5)} strokeWidth="0.7" d={ring(118, 12, 8)} />
      <path pathLength={1} style={d(0.15)} strokeWidth="0.8" d="M0 40 A40 40 0 0 0 40 0" />
      {dots(104, 16).map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="1.6"
          fill="currentColor"
          stroke="none"
          className={s.revealDot}
          style={d(0.7 + i * 0.03)}
        />
      ))}
      {dots(132, 18).map((p, i) => (
        <circle
          key={`o${i}`}
          cx={p.x}
          cy={p.y}
          r="1.1"
          fill="currentColor"
          stroke="none"
          className={s.revealDot}
          style={d(0.9 + i * 0.03)}
        />
      ))}
      {/* paisley with an inner teardrop and a dotted spine */}
      <path
        pathLength={1}
        style={d(0.6)}
        strokeWidth="1"
        d="M150 150 C120 120 150 96 172 112 C194 128 186 170 150 150 Z"
      />
      <path
        pathLength={1}
        style={d(0.8)}
        strokeWidth="0.7"
        d="M156 142 C140 126 156 114 168 122 C180 132 174 152 156 142 Z"
      />
      {flower(30, 30, 9, "f0")}
      {flower(168, 60, 6, "f1")}
      {flower(60, 168, 6, "f2")}
      {/* trailing vines along the edges */}
      <path pathLength={1} style={d(0.9)} strokeWidth="0.8" d="M140 6 C170 30 190 10 220 26 S260 50 290 30" />
      <path pathLength={1} style={d(0.9)} strokeWidth="0.8" d="M6 140 C30 170 10 190 26 220 S50 260 30 290" />
      {flower(290, 30, 5, "f3")}
      {flower(30, 290, 5, "f4")}
    </>
  );
}

function HennaLace() {
  return (
    <>
      <g>
        <Corner />
      </g>
      <g transform="matrix(-1 0 0 1 390 0)">
        <Corner />
      </g>
      <g transform="matrix(1 0 0 -1 0 844)">
        <Corner />
      </g>
      <g transform="matrix(-1 0 0 -1 390 844)">
        <Corner />
      </g>
    </>
  );
}
