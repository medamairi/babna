"use client";

import { useEffect } from "react";

/**
 * 2D opening (default and fallback): a modern arch whose two door leaves swing open, then
 * light fills the doorway. Pure SVG + CSS, no library, honours prefers-reduced-motion.
 */
export function ArchOpening2D({ opening, onDone }: { opening: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!opening) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(onDone, reduced ? 50 : 1900);
    return () => clearTimeout(id);
  }, [opening, onDone]);

  return (
    <div aria-hidden className="absolute inset-0 flex items-center justify-center">
      <svg viewBox="0 0 200 280" className="h-[70dvh] max-h-[560px] w-auto" style={{ perspective: "600px" }}>
        <defs>
          <clipPath id="arch">
            <path d="M20 280V100a80 80 0 0 1 160 0v180z" />
          </clipPath>
          <radialGradient id="light" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="100%" stopColor="var(--inv-accent)" />
          </radialGradient>
        </defs>
        <path d="M20 280V100a80 80 0 0 1 160 0v180z" fill="url(#light)" />
        <g clipPath="url(#arch)">
          <rect
            x="20"
            y="0"
            width="80"
            height="280"
            fill="var(--inv-deep)"
            style={{
              transformOrigin: "20px 140px",
              transformBox: "view-box",
              transition: "transform 1.4s cubic-bezier(.6,.05,.3,1) .2s",
              transform: opening ? "rotateY(-100deg)" : "none",
            }}
          />
          <rect
            x="100"
            y="0"
            width="80"
            height="280"
            fill="var(--inv-deep)"
            style={{
              transformOrigin: "180px 140px",
              transformBox: "view-box",
              transition: "transform 1.4s cubic-bezier(.6,.05,.3,1) .2s",
              transform: opening ? "rotateY(100deg)" : "none",
            }}
          />
          <circle
            cx="92"
            cy="170"
            r="3"
            fill="var(--inv-accent)"
            style={{ opacity: opening ? 0 : 1, transition: "opacity .3s" }}
          />
          <circle
            cx="108"
            cy="170"
            r="3"
            fill="var(--inv-accent)"
            style={{ opacity: opening ? 0 : 1, transition: "opacity .3s" }}
          />
        </g>
        <path
          d="M20 280V100a80 80 0 0 1 160 0v180"
          fill="none"
          stroke="var(--inv-ink)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
