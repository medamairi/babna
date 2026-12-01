"use client";

import { useEffect } from "react";

/**
 * 2D opening (default and fallback): a frosted-glass arch door over the template's animated scene.
 * Its two light leaves swing open, then soft light fills the doorway. Pure SVG + CSS, no library,
 * honours prefers-reduced-motion. Light colours only (template rule v4): leaves use the palette's
 * light tone, the frame its deep tone.
 */
export function ArchOpening2D({ opening, onDone }: { opening: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!opening) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(onDone, reduced ? 50 : 2000);
    return () => clearTimeout(id);
  }, [opening, onDone]);

  const leaf = (side: "start" | "end") => ({
    transformOrigin: side === "start" ? "24px 150px" : "176px 150px",
    transformBox: "view-box" as const,
    transition: "transform 1.5s cubic-bezier(.6,.05,.3,1) .15s, opacity 1.2s ease .5s",
    transform: opening ? `perspective(500px) rotateY(${side === "start" ? -105 : 105}deg)` : "none",
    opacity: opening ? 0 : 1,
  });

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <svg
        viewBox="0 0 200 290"
        className="h-[56dvh] max-h-[520px] w-auto drop-shadow-[0_18px_40px_rgba(0,0,0,0.12)] motion-safe:animate-[doorIn_1.2s_cubic-bezier(.2,.7,.2,1)_both]"
        style={{ transition: "opacity .9s ease 1.1s", opacity: opening ? 0 : 1 }}
      >
        <defs>
          <clipPath id="arch-door">
            <path d="M24 290V104a76 76 0 0 1 152 0v186z" />
          </clipPath>
          <radialGradient id="arch-light" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--inv-accent)" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        <path d="M24 290V104a76 76 0 0 1 152 0v186z" fill="url(#arch-light)" />
        <g clipPath="url(#arch-door)">
          <g style={leaf("start")}>
            <rect x="24" y="0" width="76" height="290" fill="var(--inv-light)" fillOpacity="0.82" />
            <path d="M36 290V112a56 56 0 0 1 56 -40V290" fill="none" stroke="var(--inv-deep)" strokeOpacity="0.35" />
            <circle cx="90" cy="186" r="3" fill="var(--inv-deep)" />
          </g>
          <g style={leaf("end")}>
            <rect x="100" y="0" width="76" height="290" fill="var(--inv-light)" fillOpacity="0.82" />
            <path d="M164 290V112a56 56 0 0 0 -56 -40V290" fill="none" stroke="var(--inv-deep)" strokeOpacity="0.35" />
            <circle cx="110" cy="186" r="3" fill="var(--inv-deep)" />
          </g>
        </g>
        <path
          d="M24 290V104a76 76 0 0 1 152 0v186"
          fill="none"
          stroke="var(--inv-deep)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
