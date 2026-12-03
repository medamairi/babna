"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import s from "./scratch.module.css";
import { seeded, useOpeningTimer, type OpeningSceneProps } from "./shared";

const BRUSH = 22;
const CLEAR_RATIO = 0.45;

/**
 * "Grattez": a scratch card hides the date. The guest scratches the shiny layer with a finger;
 * past about half, the rest melts away, confetti pops and the invitation opens. The "open" button
 * still works for guests who do not want to scratch. One small 2D canvas, no library.
 */
export default function Scratch({ state, onOpen, onDone, onPrime, title, date, labels }: OpeningSceneProps) {
  useOpeningTimer(state, 2600, onDone);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [touched, setTouched] = useState(false);
  const confetti = useMemo(() => makeConfetti(), []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const paint = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const g = c.getContext("2d");
      if (!g) return;
      g.scale(dpr, dpr);
      const css = getComputedStyle(c);
      const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
      const accent = v("--inv-accent", "#D9B56A");
      const sky = v("--inv-sky", "#EEF3F7");
      const mid = v("--inv-mid", "#C9D6E0");
      // Pearl foil: the palette's soft tones with a white sheen, a touch of accent at the edges.
      const grad = g.createLinearGradient(0, 0, r.width, r.height);
      grad.addColorStop(0, mid);
      grad.addColorStop(0.28, sky);
      grad.addColorStop(0.46, "#ffffff");
      grad.addColorStop(0.6, sky);
      grad.addColorStop(0.85, mid);
      grad.addColorStop(1, accent);
      g.fillStyle = grad;
      g.fillRect(0, 0, r.width, r.height);
      // Fine brushed-metal lines and a few sparkles.
      const rnd = seeded(3);
      g.globalAlpha = 0.18;
      g.strokeStyle = "#fff";
      for (let x = -r.height; x < r.width; x += 6) {
        g.beginPath();
        g.moveTo(x, r.height);
        g.lineTo(x + r.height, 0);
        g.stroke();
      }
      g.globalAlpha = 0.7;
      g.fillStyle = accent;
      for (let i = 0; i < 40; i++) {
        g.beginPath();
        g.arc(rnd() * r.width, rnd() * r.height, 0.6 + rnd() * 1.4, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    };
    paint();
    return () => undefined;
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || state !== "closed") return;
    const g = c.getContext("2d");
    if (!g) return;
    let down = false;
    let last: { x: number; y: number } | null = null;
    let moves = 0;
    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const scratch = (p: { x: number; y: number }) => {
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
      g.lineJoin = "round";
      g.lineWidth = BRUSH * 2;
      g.beginPath();
      g.moveTo((last ?? p).x, (last ?? p).y);
      g.lineTo(p.x, p.y);
      g.stroke();
      last = p;
      if (++moves % 8 === 0 && cleared(c) > CLEAR_RATIO) onOpen();
    };
    const onDown = (e: PointerEvent) => {
      down = true;
      last = null;
      c.setPointerCapture(e.pointerId);
      setTouched(true);
      onPrime();
      scratch(at(e));
    };
    const onMove = (e: PointerEvent) => down && scratch(at(e));
    const onUp = () => {
      down = false;
      last = null;
      if (cleared(c) > CLEAR_RATIO) onOpen();
    };
    c.addEventListener("pointerdown", onDown);
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointercancel", onUp);
    return () => {
      c.removeEventListener("pointerdown", onDown);
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerup", onUp);
      c.removeEventListener("pointercancel", onUp);
    };
  }, [state, onOpen, onPrime]);

  return (
    <div className={s.root} data-state={state}>
      <div className={s.backdrop} />
      <div className={s.stage}>
        <div className={s.card}>
          <div className={s.under}>
            <span className={s.kicker}>{labels.saveTheDate}</span>
            <span className={s.date}>{date ?? title}</span>
            {date && <span className={s.title}>{title}</span>}
          </div>
          <canvas ref={canvas} className={s.foil} aria-label={labels.scratch} role="img" />
          <p className={s.label} data-hidden={touched || undefined} aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <path
                d="M7 13.5V6a1.5 1.5 0 0 1 3 0v5m0-1.5V4.5a1.5 1.5 0 0 1 3 0V10m0-.5V6a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-5-2.7L5 14.5a1.6 1.6 0 0 1 2.6-1.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {labels.scratch}
          </p>
          <div className={s.confetti} aria-hidden>
            {confetti.map((style, i) => (
              <span key={i} style={style} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Share of the foil already scratched away (samples one pixel in 64). */
function cleared(c: HTMLCanvasElement): number {
  const g = c.getContext("2d");
  if (!g || !c.width || !c.height) return 0;
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let clear = 0;
  let total = 0;
  for (let i = 3; i < data.length; i += 4 * 64) {
    total++;
    if (data[i] < 40) clear++;
  }
  return total ? clear / total : 0;
}

type Vars = CSSProperties & Record<`--${string}`, string>;

function makeConfetti(): Vars[] {
  const rnd = seeded(9);
  const colours = ["var(--inv-accent)", "var(--inv-deep)", "var(--inv-mid)", "var(--inv-sky)"];
  return Array.from({ length: 28 }, (_, i) => {
    const a = rnd() * Math.PI * 2;
    const d = 120 + rnd() * 140;
    return {
      "--dx": `${Math.round(Math.cos(a) * d)}px`,
      "--dy": `${Math.round(Math.sin(a) * d - 60)}px`,
      "--rot": `${Math.round(rnd() * 720 - 360)}deg`,
      "--delay": `${(rnd() * 0.15).toFixed(2)}s`,
      background: colours[i % colours.length],
      borderRadius: i % 3 === 0 ? "50%" : "2px",
    };
  });
}
