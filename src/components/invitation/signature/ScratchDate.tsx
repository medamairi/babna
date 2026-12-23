"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./signature.module.css";

interface Props {
  /** Words printed on the gold foil, e.g. "Grattez pour découvrir la date". */
  label: string;
  children: ReactNode;
  /**
   * Sceau de minuit (Dec 20 2026, after Mohamed's Zareqia reel): the foil is a gold heart, the date is written on an
   * ivory heart under it, and once it is scratched a burst of gold confetti and a line (`forever`) follow.
   */
  heart?: boolean;
  forever?: string;
  /** The host switched the foil off: the date is simply shown. */
  still?: boolean;
}

// the heart both the foil and the paper are cut to, in a 220 x 200 box
const HEART =
  "M110 196C96 182 8 126 8 62 8 30 32 6 62 6c22 0 38 12 48 30C120 18 136 6 158 6c30 0 54 24 54 56 0 64-88 120-102 134z";
const CONFETTI = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2 + (i % 3) * 0.3;
  const r = 90 + ((i * 37) % 70);
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.8 - 30), delay: (i % 5) * 0.06 };
});

/**
 * Date to scratch (Dec 10 2026, a Far7a idea done our way): the date of the big day sits under a sheet of gold
 * foil drawn on a canvas; the guest rubs it off with a finger. Once about half is gone the foil fades away. The
 * date is in the HTML from the start, so without JS (or with reduced motion) it is simply shown.
 */
export function ScratchDate({ label, children, heart = false, forever, still = false }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"off" | "foil" | "clearing" | "done">("off");

  useEffect(() => {
    if (still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = box.current;
    if (!el) return;
    // the foil is drawn to the size of the box, which has none until the page under the opening is laid out
    const ro = new ResizeObserver(() => {
      if (!el.offsetWidth) return;
      ro.disconnect();
      setState("foil");
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [still]);

  useEffect(() => {
    if (state !== "foil") return;
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { width: w, height: h } = el.getBoundingClientRect();
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(el);
    // the template's own foil metal (rose gold, copper, pearl...) or its gold
    const v = (k: string, d: string) =>
      css.getPropertyValue(`--sg-foil-${k}`).trim() || css.getPropertyValue(`--sg-gold-${k}`).trim() || d;
    const g1 = v("1", "#7a5a2b");
    const g2 = v("2", "#b8914f");
    const g3 = v("3", "#e6c98c");
    // brushed gold foil with a soft sheen and a fine grain
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, g2);
    grad.addColorStop(0.35, g3);
    grad.addColorStop(0.5, "#fff6dc");
    grad.addColorStop(0.65, g3);
    grad.addColorStop(1, g2);
    ctx.fillStyle = grad;
    if (heart) {
      ctx.save();
      ctx.scale(w / 220, h / 200);
      ctx.fill(new Path2D(HEART));
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 14);
      ctx.fill();
    }
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < (w * h) / 18; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.18)" : "rgba(90,60,20,.12)";
      ctx.fillRect(rnd() * w, rnd() * h, 1, 1);
    }
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 1;
    if (heart) {
      ctx.save();
      ctx.translate(w * 0.06, h * 0.06);
      ctx.scale((w * 0.88) / 220, (h * 0.88) / 200);
      ctx.stroke(new Path2D(HEART));
      ctx.restore();
      // the grain was sprinkled on the whole box: keep it inside the heart
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = "#000"; // opaque: destination-in keeps the foil's own alpha
      ctx.save();
      ctx.scale(w / 220, h / 200);
      ctx.fill(new Path2D(HEART));
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
    } else {
      ctx.beginPath();
      ctx.roundRect(6, 6, w - 12, h - 12, 10);
      ctx.stroke();
    }
    if (!heart) {
      ctx.fillStyle = g1;
      ctx.font = `500 15px ${css.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, w / 2, h / 2);
    }

    ctx.globalCompositeOperation = "destination-out";
    let last: { x: number; y: number } | null = null;
    let moves = 0;
    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const rub = (p: { x: number; y: number }) => {
      ctx.lineCap = "round";
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(last?.x ?? p.x, last?.y ?? p.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
      if (++moves % 12 === 0) {
        const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
        let clear = 0;
        for (let i = 3; i < data.length; i += 64) if (data[i] < 40) clear++;
        if (clear / (data.length / 64) > 0.5) setState("clearing");
      }
    };
    const down = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId);
      last = null;
      rub(at(e));
    };
    const move = (e: PointerEvent) => {
      if (e.buttons || e.pointerType === "touch") rub(at(e));
    };
    const up = () => (last = null);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    // an up or down swipe that starts on the foil scrolls the page: the browser takes the finger over
    cv.addEventListener("pointercancel", up);
    return () => {
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
    };
  }, [state, label, heart]);

  useEffect(() => {
    if (state !== "clearing") return;
    const id = window.setTimeout(() => setState("done"), 900);
    return () => window.clearTimeout(id);
  }, [state]);

  if (heart) {
    return (
      <>
        <div className={s.sldHeartBox}>
          <div ref={box} className={s.scratch} data-state={state}>
            <div className={s.sldHeartPaper}>{children}</div>
            {(state === "foil" || state === "clearing") && (
              <canvas ref={canvas} className={s.scratchFoil} aria-label={label} role="img" />
            )}
          </div>
          {(state === "clearing" || state === "done") && (
            <span className={s.sldConfetti} aria-hidden>
              {CONFETTI.map((c, i) => (
                <i
                  key={i}
                  style={{ "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, animationDelay: `${c.delay}s` } as CSSProperties}
                />
              ))}
            </span>
          )}
        </div>
        {forever && (
          <p className={s.sldForeverLine} data-shown={state === "off" || state === "foil" ? undefined : ""}>
            {forever}
          </p>
        )}
      </>
    );
  }
  return (
    <div ref={box} className={s.scratch} data-state={state}>
      {children}
      {(state === "foil" || state === "clearing") && (
        <canvas ref={canvas} className={s.scratchFoil} aria-label={label} role="img" />
      )}
    </div>
  );
}
