"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./signature.module.css";

interface Props {
  /** Words printed on the gold foil, e.g. "Grattez pour découvrir la date". */
  label: string;
  /** Scatter small cut stones over the foil (Sendouk). */
  gems?: boolean;
  children: ReactNode;
}

/**
 * Date to scratch (Dec 10 2026, a Far7a idea done our way): the date of the big day sits under a sheet of gold
 * foil drawn on a canvas; the guest rubs it off with a finger. Once about half is gone the foil fades away. The
 * date is in the HTML from the start, so without JS (or with reduced motion) it is simply shown.
 */
export function ScratchDate({ label, gems = false, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"off" | "foil" | "clearing" | "done">("off");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setState("foil"), 0);
    return () => window.clearTimeout(id);
  }, []);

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
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 14);
    ctx.fill();
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < (w * h) / 18; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.18)" : "rgba(90,60,20,.12)";
      ctx.fillRect(rnd() * w, rnd() * h, 1, 1);
    }
    if (gems) {
      const stones = ["#ffffff", "#c2183b", "#1f4fb8", "#138a5b", "#f3c64c", "#dcebff"];
      for (let i = 0; i < 26; i++) {
        const x = 14 + rnd() * (w - 28);
        const y = 10 + rnd() * (h - 20);
        if (Math.abs(y - h / 2) < 12 && Math.abs(x - w / 2) < w * 0.32) continue; // keep the words clear
        const r = 2.2 + rnd() * 2.6;
        ctx.fillStyle = stones[i % stones.length];
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y - r * 0.2);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y - r * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.fillRect(x - r * 0.45, y - r * 0.55, r * 0.4, r * 0.3);
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 10);
    ctx.stroke();
    ctx.fillStyle = g1;
    ctx.font = `500 15px ${css.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, h / 2);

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
        for (let i = 3; i < data.length; i += 64) if (data[i] === 0) clear++;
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
    return () => {
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
    };
  }, [state, label, gems]);

  useEffect(() => {
    if (state !== "clearing") return;
    const id = window.setTimeout(() => setState("done"), 900);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <div ref={box} className={s.scratch} data-state={state}>
      {children}
      {(state === "foil" || state === "clearing") && (
        <canvas ref={canvas} className={s.scratchFoil} aria-label={label} role="img" />
      )}
    </div>
  );
}
