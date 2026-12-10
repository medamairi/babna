import type { CSSProperties, ReactNode } from "react";
import r from "./rituals.module.css";

/**
 * Openings drawn from Tunisian wedding rituals (Dec 10 2026, after the Far7a study): the objects of our own
 * celebrations instead of photoreal AI video. All SVG + CSS, in the template's colours, nothing heavy before the
 * tap.
 * - trace: a gold line draws an arched medina door by itself, nail by nail, then the leaves open.
 * - sendouk: the bride's chest, ivory lacquer with brass bands and mother-of-pearl; the lock turns, the lid lifts
 *   and the invitation rises out of it in a warm light.
 * - mkabb: the henna tray seen from above under its embroidered dome cover; the tassel is pulled, the cover
 *   lifts away and shows the henna bowl, the candles and the rose petals.
 */
export type RitualKind = "trace" | "sendouk" | "mkabb";

interface Props {
  kind: RitualKind;
  state: "closed" | "opening" | "open";
  onOpen: () => void;
  label: string;
  monogram: string;
  sealSrc: string;
  /** Text printed on the card that rises out of the chest. */
  cardTitle: ReactNode;
}

export function RitualStage({ kind, state, onOpen, label, monogram, sealSrc, cardTitle }: Props) {
  const tap = (
    <button type="button" className={r.tap} onClick={onOpen} aria-label={label} disabled={state !== "closed"}>
      {kind === "trace" ? (
        <span className={r.traceSeal}>
          {(["a", "b"] as const).map((h) => (
            <span key={h} className={r.half} data-half={h}>
              {/* eslint-disable-next-line @next/next/no-img-element -- wax seal render, tiny and above the fold */}
              <img src={sealSrc} alt="" fetchPriority="high" />
              <span className={r.mono} aria-hidden>
                {monogram}
              </span>
            </span>
          ))}
        </span>
      ) : kind === "sendouk" ? (
        <Lock />
      ) : (
        <Tassel />
      )}
    </button>
  );
  return (
    <div className={r.stage} data-kind={kind} data-state={state}>
      {kind === "trace" ? (
        <TraceDoor tap={tap} />
      ) : kind === "sendouk" ? (
        <Sendouk cardTitle={cardTitle} tap={tap} />
      ) : (
        <Mkabb tap={tap} />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- trace ---------------------------------- */

/** Arch of the doorway: centre (150, 178), the leaves meet at x = 150. */
const ARCH_OUT = "M14 548 V178 A136 136 0 0 1 286 178 V548";
const ARCH_MID = "M26 548 V178 A124 124 0 0 1 274 178 V548";
const LEAF_L = "M34 548 V178 A116 116 0 0 1 150 62 V548 Z";

/** Points of the nail pattern of a medina door, for the left leaf (mirrored for the right one). */
function nails(): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  // border of nails following the leaf's edge, 10 px inside
  for (let a = 180; a <= 268; a += 8) {
    const rad = (a * Math.PI) / 180;
    pts.push({ x: 150 + 104 * Math.cos(rad), y: 178 + 104 * Math.sin(rad) });
  }
  for (let y = 190; y <= 530; y += 17) pts.push({ x: 46, y });
  for (let y = 120; y <= 530; y += 17) pts.push({ x: 138, y });
  for (let x = 63; x <= 121; x += 17) pts.push({ x, y: 530 });
  // pointed arch of nails in the upper panel
  for (let t = 0; t <= 1.0001; t += 1 / 7) {
    const a = Math.PI * (1 - t / 2);
    pts.push({ x: 92 + 30 * Math.cos(a) * (1 - t * 0.1), y: 250 - 70 * Math.sin(a) * t - 0 });
  }
  // lozenge of nails in the lower panel, with a cross of nails in it
  const cx = 92;
  const cy = 410;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const k = 1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
    pts.push({ x: cx + 38 * Math.cos(a) * k, y: cy + 62 * Math.sin(a) * k });
  }
  for (const d of [-36, -18, 18, 36]) pts.push({ x: cx, y: cy + d });
  for (const d of [-20, 20]) pts.push({ x: cx + d, y: cy });
  pts.push({ x: cx, y: cy });
  return pts.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
}
const NAILS = nails();

function Leaf({ side }: { side: "L" | "R" }) {
  const flip = side === "R" ? "matrix(-1 0 0 1 300 0)" : undefined;
  return (
    <div className={`${r.leaf} ${side === "L" ? r.leafL : r.leafR}`}>
      <svg viewBox="0 0 300 560" aria-hidden>
        <g transform={flip}>
          <path className={r.leafFill} d={LEAF_L} />
          <path className={r.line} pathLength={1} d={LEAF_L} style={{ "--d": "0.7s" } as CSSProperties} />
          {/* panels */}
          <path
            className={r.line}
            pathLength={1}
            d="M58 300 V246 Q58 168 120 150 L126 150 V300 Z"
            style={{ "--d": "1.1s" } as CSSProperties}
          />
          <rect
            className={r.line}
            pathLength={1}
            x="58"
            y="330"
            width="68"
            height="160"
            style={{ "--d": "1.3s" } as CSSProperties}
          />
          {NAILS.map((p, i) => (
            <circle
              key={i}
              className={r.nail}
              cx={p.x}
              cy={p.y}
              r={i % 5 === 0 ? 2.6 : 2}
              style={{ "--d": `${1.5 + (i / NAILS.length) * 1.6}s` } as CSSProperties}
            />
          ))}
          {/* knocker */}
          <g className={r.knocker} style={{ "--d": "2.9s" } as CSSProperties}>
            <circle cx="122" cy="318" r="4" />
            <path d="M122 322 C108 334 108 356 122 362 C136 356 136 334 122 322 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function TraceDoor({ tap }: { tap: ReactNode }) {
  return (
    <div className={r.door}>
      <svg className={r.doorway} viewBox="0 0 300 560" aria-hidden>
        <defs>
          <radialGradient id="traceLight" cx="50%" cy="55%" r="60%">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".55" stopColor="#fffaf0" />
            <stop offset="1" stopColor="var(--sg-gold-3)" stopOpacity=".55" />
          </radialGradient>
        </defs>
        <path d={ARCH_MID} fill="url(#traceLight)" />
      </svg>
      <Leaf side="L" />
      <Leaf side="R" />
      <svg className={r.frame} viewBox="0 0 300 560" aria-hidden>
        <path
          className={`${r.line} ${r.lineBold}`}
          pathLength={1}
          d={ARCH_OUT}
          style={{ "--d": "0s" } as CSSProperties}
        />
        <path className={r.line} pathLength={1} d={ARCH_MID} style={{ "--d": "0.35s" } as CSSProperties} />
        {/* keystone and the little studs along the arch */}
        {Array.from({ length: 13 }, (_, i) => {
          const a = Math.PI + (i / 12) * Math.PI;
          return (
            <circle
              key={i}
              className={r.nail}
              cx={Math.round((150 + 130 * Math.cos(a)) * 10) / 10}
              cy={Math.round((178 + 130 * Math.sin(a)) * 10) / 10}
              r={i === 6 ? 3.4 : 2.2}
              style={{ "--d": `${0.9 + i * 0.06}s` } as CSSProperties}
            />
          );
        })}
        <path className={r.line} pathLength={1} d="M2 548 H298" style={{ "--d": "0.2s" } as CSSProperties} />
      </svg>
      {tap}
    </div>
  );
}

/* --------------------------------------------------------------- sendouk --------------------------------- */

/** Brass band with rivets and mother-of-pearl lozenges, along the top or bottom of the chest. */
function Band({ y, w = 300, x = 10 }: { y: number; w?: number; x?: number }) {
  const n = Math.floor(w / 25);
  return (
    <g>
      <rect className={r.brass} x={x} y={y} width={w} height="10" rx="1.5" />
      {Array.from({ length: n }, (_, i) => {
        const cx = x + 12.5 + i * (w / n);
        return i % 2 ? (
          <path key={i} className={r.nacre} d={`M${cx} ${y + 1.5} l5 3.5 -5 3.5 -5 -3.5z`} />
        ) : (
          <circle key={i} className={r.rivet} cx={cx} cy={y + 5} r="2.1" />
        );
      })}
    </g>
  );
}

function Sendouk({ cardTitle, tap }: { cardTitle: ReactNode; tap: ReactNode }) {
  return (
    <div className={r.chest}>
      <div className={r.chest3d}>
        {/* inside of the chest, lit when the lid lifts */}
        <div className={r.inside} />
        <div className={r.card}>
          <span className={r.cardBorder} />
          <span className={r.cardTitle}>{cardTitle}</span>
        </div>
        {/* lid: a box hinged at the back edge of the chest */}
        <div className={r.lid}>
          <div className={r.lidTop} />
          <div className={r.lidLining} />
          <div className={r.lidFront}>
            <svg viewBox="0 0 320 56" preserveAspectRatio="none" aria-hidden>
              <rect className={r.lacquer} x="0" y="0" width="320" height="56" rx="4" />
              <Band x={0} y={44} w={320} />
              <path className={r.gilt} d="M14 10 H306 M14 36 H306" />
              {Array.from({ length: 11 }, (_, i) => (
                <path key={i} className={i % 2 ? r.nacre : r.giltFill} d={`M${30 + i * 26} 23 l7 -7 7 7 -7 7z`} />
              ))}
            </svg>
          </div>
        </div>
        <div className={r.front}>
          <svg viewBox="0 0 320 210" aria-hidden>
            <defs>
              <clipPath id="sdkL">
                <path d="M26 192 V76 Q26 34 70 30 Q114 34 114 76 V192 Z" />
              </clipPath>
              <clipPath id="sdkR">
                <path d="M206 192 V76 Q206 34 250 30 Q294 34 294 76 V192 Z" />
              </clipPath>
            </defs>
            <rect className={r.lacquer} x="0" y="0" width="320" height="200" rx="4" />
            <Band x={0} y={0} w={320} />
            <Band x={0} y={186} w={320} />
            {/* painted panels with Redouté roses, as the painters of Tunis decorated the bride's chest */}
            <path className={r.panel} d="M26 192 V76 Q26 34 70 30 Q114 34 114 76 V192 Z" />
            <path className={r.panel} d="M206 192 V76 Q206 34 250 30 Q294 34 294 76 V192 Z" />
            <g clipPath="url(#sdkL)">
              <image
                href="/signature/flora/rose-alba.webp"
                x="18"
                y="60"
                width="110"
                height="140"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
            <g clipPath="url(#sdkR)">
              <image
                href="/signature/flora/rose-damascena.webp"
                x="194"
                y="60"
                width="110"
                height="140"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
            <path className={r.gilt} d="M26 192 V76 Q26 34 70 30 Q114 34 114 76 V192 Z" />
            <path className={r.gilt} d="M206 192 V76 Q206 34 250 30 Q294 34 294 76 V192 Z" />
            <path className={r.giltThin} d="M32 186 V78 Q32 40 70 36 Q108 40 108 78 V186" />
            <path className={r.giltThin} d="M212 186 V78 Q212 40 250 36 Q288 40 288 78 V186" />
            {/* centre panel: lock plate background, mother-of-pearl rosette */}
            <path className={r.panel} d="M126 192 V40 H194 V192 Z" />
            <path className={r.gilt} d="M126 192 V40 H194 V192 Z" />
            {Array.from({ length: 8 }, (_, i) => (
              <ellipse
                key={i}
                className={r.nacre}
                cx="160"
                cy="150"
                rx="5"
                ry="13"
                transform={`rotate(${i * 45} 160 150) translate(0 -14)`}
              />
            ))}
            <circle className={r.giltFill} cx="160" cy="150" r="5" />
            {/* corner brass */}
            {[
              [0, 10],
              [320, 10],
              [0, 186],
              [320, 186],
            ].map(([x, y], i) => (
              <path key={i} className={r.brass} d={`M${x} ${y} h${x ? -18 : 18} l${x ? 6 : -6} 6 h${x ? 12 : -12}z`} />
            ))}
          </svg>
        </div>
        <div className={r.feet}>
          <span />
          <span />
        </div>
        {tap}
      </div>
      <span className={r.glow} />
    </div>
  );
}

/** Brass lock plate with its keyhole: the tap target of the chest. */
function Lock() {
  return (
    <span className={r.lock}>
      <svg viewBox="0 0 60 84" aria-hidden>
        <defs>
          <linearGradient id="lockGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--sg-gold-3)" />
            <stop offset=".5" stopColor="var(--sg-gold-2)" />
            <stop offset="1" stopColor="var(--sg-gold-1)" />
          </linearGradient>
        </defs>
        <path
          d="M30 2 C40 10 54 12 56 24 C58 40 50 50 50 62 C50 74 40 82 30 82 C20 82 10 74 10 62 C10 50 2 40 4 24 C6 12 20 10 30 2 Z"
          fill="url(#lockGold)"
          stroke="var(--sg-gold-1)"
          strokeWidth="1"
        />
        <path
          d="M30 9 C38 15 48 17 49 26 C50 39 44 48 44 60 C44 69 37 75 30 75 C23 75 16 69 16 60 C16 48 10 39 11 26 C12 17 22 15 30 9 Z"
          fill="none"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth=".8"
        />
        <g className={r.key}>
          <circle cx="30" cy="40" r="6" fill="#3b2a12" />
          <path d="M27 44 L33 44 L35 60 L25 60 Z" fill="#3b2a12" />
        </g>
      </svg>
    </span>
  );
}

/* ----------------------------------------------------------------- mkabb --------------------------------- */

function Mkabb({ tap }: { tap: ReactNode }) {
  const petals = Array.from({ length: 26 }, (_, i) => {
    const a = i * 2.39996;
    const d = 70 + ((i * 37) % 80);
    return {
      x: Math.round((180 + d * Math.cos(a)) * 10) / 10,
      y: Math.round((180 + d * Math.sin(a)) * 10) / 10,
      rot: (i * 53) % 360,
      tone: i % 3,
    };
  });
  const candles = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    return { x: Math.round((180 + 92 * Math.cos(a)) * 10) / 10, y: Math.round((180 + 92 * Math.sin(a)) * 10) / 10 };
  });
  return (
    <div className={r.tray}>
      <svg className={r.trayArt} viewBox="0 0 360 360" aria-hidden>
        <defs>
          <radialGradient id="trayMetal" cx="45%" cy="40%" r="70%">
            <stop offset="0" stopColor="var(--sg-gold-3)" />
            <stop offset=".7" stopColor="var(--sg-gold-2)" />
            <stop offset="1" stopColor="var(--sg-gold-1)" />
          </radialGradient>
          <radialGradient id="flame" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff8e0" />
            <stop offset=".4" stopColor="#ffd98a" stopOpacity=".9" />
            <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="henna" cx="45%" cy="40%" r="60%">
            <stop offset="0" stopColor="#8d7a45" />
            <stop offset="1" stopColor="#5f5129" />
          </radialGradient>
        </defs>
        {/* tray: chased rim, plain well */}
        <circle cx="180" cy="180" r="176" fill="url(#trayMetal)" />
        <circle cx="180" cy="180" r="160" className={r.trayWell} />
        <circle cx="180" cy="180" r="168" className={r.chase} />
        {Array.from({ length: 48 }, (_, i) => (
          <path key={i} className={r.chase} d="M180 8 q4 4 0 8 q-4 -4 0 -8z" transform={`rotate(${i * 7.5} 180 180)`} />
        ))}
        {/* rose petals and jasmine buds on the tray */}
        {petals.map((p, i) => (
          <ellipse
            key={i}
            className={r.petal}
            data-tone={p.tone}
            cx={p.x}
            cy={p.y}
            rx="7"
            ry="4.5"
            transform={`rotate(${p.rot} ${p.x} ${p.y})`}
          />
        ))}
        {petals.slice(0, 12).map((p, i) => (
          <g key={i} transform={`translate(${Math.round((360 - p.x) * 10) / 10} ${p.y}) rotate(${p.rot})`}>
            {Array.from({ length: 5 }, (_, k) => (
              <ellipse
                key={k}
                className={r.jasmine}
                cx="0"
                cy="-3.4"
                rx="1.8"
                ry="3.4"
                transform={`rotate(${k * 72})`}
              />
            ))}
          </g>
        ))}
        {/* candles, seen from above */}
        {candles.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="11" className={r.candle} />
            <circle
              className={r.flame}
              cx={c.x}
              cy={c.y}
              r="20"
              fill="url(#flame)"
              style={{ animationDelay: `${i * 0.23}s` }}
            />
            <circle cx={c.x} cy={c.y} r="1.6" fill="#5a4630" />
          </g>
        ))}
        {/* henna bowl */}
        <circle cx="180" cy="180" r="50" className={r.bowl} />
        <circle cx="180" cy="180" r="44" className={r.bowlRim} />
        <circle cx="180" cy="180" r="38" fill="url(#henna)" />
        <path
          className={r.swirl}
          d="M180 180 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1 -17 0 a15 15 0 1 1 29 0 a21 21 0 1 1 -40 0"
        />
      </svg>
      <div className={r.cover}>
        <svg viewBox="0 0 360 360" aria-hidden>
          <defs>
            <radialGradient id="satin" cx="42%" cy="36%" r="72%">
              <stop offset="0" stopColor="#fff" stopOpacity=".9" />
              <stop offset=".35" stopColor="var(--sg-ribbon)" />
              <stop offset="1" stopColor="var(--sg-ribbon-edge)" />
            </radialGradient>
          </defs>
          {/* gold fringe around the edge */}
          {Array.from({ length: 120 }, (_, i) => (
            <path key={i} className={r.fringe} d="M180 4 v12" transform={`rotate(${i * 3} 180 180)`} />
          ))}
          <circle cx="180" cy="180" r="166" fill="url(#satin)" />
          {/* folds of the silk, radiating from the top of the dome */}
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} className={r.fold} d="M180 180 Q196 100 180 16" transform={`rotate(${i * 22.5} 180 180)`} />
          ))}
          {/* embroidered harqus band: lozenges, dots and chevrons in gold thread */}
          <circle cx="180" cy="180" r="150" className={r.thread} />
          <circle cx="180" cy="180" r="128" className={r.thread} />
          {Array.from({ length: 24 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 15} 180 180)`}>
              <path className={r.thread} d="M180 33 l7 6 -7 6 -7 -6z" />
              <circle className={r.threadDot} cx="180" cy="39" r="1.3" />
              <path className={r.thread} d="M173 48 l7 -4 7 4" transform="rotate(7.5 180 180)" />
            </g>
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30} 180 180)`}>
              <path className={r.thread} d="M180 70 C190 86 190 100 180 112 C170 100 170 86 180 70 Z" />
              <circle className={r.threadDot} cx="180" cy="62" r="1.6" />
            </g>
          ))}
          <circle cx="180" cy="180" r="62" className={r.thread} />
          <circle cx="180" cy="180" r="56" className={r.threadThin} />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              className={r.thread}
              d="M180 128 C198 146 198 160 180 172 C162 160 162 146 180 128 Z"
              transform={`rotate(${i * 45} 180 180)`}
            />
          ))}
        </svg>
      </div>
      {tap}
    </div>
  );
}

/** Silk tassel at the top of the cover: the tap target of the henna tray. */
function Tassel() {
  return (
    <span className={r.tassel}>
      <svg viewBox="0 0 80 80" aria-hidden>
        <defs>
          <radialGradient id="knot" cx="40%" cy="35%" r="65%">
            <stop offset="0" stopColor="var(--sg-gold-3)" />
            <stop offset=".6" stopColor="var(--sg-gold-2)" />
            <stop offset="1" stopColor="var(--sg-gold-1)" />
          </radialGradient>
        </defs>
        {Array.from({ length: 48 }, (_, i) => (
          <path
            key={i}
            d="M40 40 L40 4"
            stroke={i % 2 ? "var(--sg-gold-2)" : "var(--sg-gold-3)"}
            strokeWidth="1.8"
            strokeLinecap="round"
            transform={`rotate(${i * 7.5} 40 40)`}
          />
        ))}
        <circle cx="40" cy="40" r="16" fill="url(#knot)" stroke="var(--sg-gold-1)" strokeWidth=".8" />
        <circle cx="40" cy="40" r="8" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />
      </svg>
    </span>
  );
}
