"use client";

import type { ReactNode } from "react";
import { OPENING_KEYS, type OpeningKey } from "@/lib/openings";
import type { Dictionary } from "@/lib/i18n/dictionaries";

interface Props {
  value: OpeningKey;
  recommended: OpeningKey;
  t: Dictionary["editor"]["opening"];
  onChange: (key: OpeningKey) => void;
  onPlay: () => void;
}

/** Choice of the opening animation: one card per opening, the template's own marked "recommended". */
export function OpeningPicker({ value, recommended, t, onChange, onPlay }: Props) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{t.title}</legend>
      <p className="mt-1 text-sm text-nuit/70">{t.hint}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {OPENING_KEYS.filter((key) => key !== "seal").map((key) => {
          const on = key === value;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(key)}
              title={t.descriptions[key]}
              className={`flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-start transition ${on ? "border-bleu bg-ciel/25 ring-2 ring-bleu/30" : "border-nuit/10 bg-surface hover:border-nuit/25"}`}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className={on ? "text-bleu" : "text-nuit/60"}>{GLYPHS[key]}</span>
                {key === recommended && (
                  <span className="rounded-full bg-ecume px-2 py-0.5 text-[11px] font-medium text-nuit">
                    {t.default}
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold">{t.names[key]}</span>
              <span className="text-xs leading-snug text-nuit/65">{t.descriptions[key]}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onPlay}
        className="mt-3 inline-flex items-center gap-2 rounded-full border border-bleu px-4 py-2 text-sm font-medium text-bleu hover:bg-bleu hover:text-on-accent"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden className="rtl:-scale-x-100">
          <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
        </svg>
        {t.play}
      </button>
    </fieldset>
  );
}

const icon = (children: ReactNode) => (
  <svg
    viewBox="0 0 32 32"
    width="28"
    height="28"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

/** Small line icons, one per opening. */
const GLYPHS: Record<OpeningKey, ReactNode> = {
  door: icon(
    <>
      <path d="M7 29V13a9 9 0 0 1 18 0v16" />
      <path d="M16 6v23M13 19h.01M19 19h.01" />
    </>,
  ),
  envelope: icon(
    <>
      <rect x="4" y="8" width="24" height="17" rx="2" />
      <path d="M4 9l12 9 12-9" />
      <circle cx="16" cy="18" r="3" fill="currentColor" />
    </>,
  ),
  veil: icon(
    <>
      <path d="M4 5h24" />
      <path d="M6 5c0 9 3 17 7 22M10 5c0 8 2 15 5 21M26 5c0 9-3 17-7 22M22 5c0 8-2 15-5 21" />
    </>,
  ),
  unfold: icon(
    <>
      <path d="M8 4h16v8H8zM8 12h16v8H8z" />
      <path d="M8 20l3 8h16l-3-8" />
    </>,
  ),
  jasmine: icon(
    <>
      <circle cx="16" cy="16" r="2.4" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="16" cy="9.5" rx="3" ry="5" transform={`rotate(${a} 16 16)`} />
      ))}
    </>,
  ),
  wave: icon(
    <>
      <path d="M3 14c3-3 6-3 9 0s6 3 9 0 5-3 8-1" />
      <path d="M3 20c3-3 6-3 9 0s6 3 9 0 5-3 8-1" />
      <circle cx="22" cy="7" r="2.5" />
    </>,
  ),
  scratch: icon(
    <>
      <rect x="4" y="8" width="24" height="16" rx="3" />
      <path d="M9 19c3-5 5 1 8-4s4 1 6-2" />
    </>,
  ),
  balloons: icon(
    <>
      <ellipse cx="12" cy="11" rx="5.5" ry="6.5" />
      <ellipse cx="21" cy="13" rx="5" ry="6" />
      <path d="M12 17.5c-1 3 1 5 3 11M21 19c0 3-2 5-6 9.5" />
    </>,
  ),
  grid: icon(
    <>
      <rect x="5" y="5" width="9" height="9" rx="1.5" />
      <rect x="18" y="5" width="9" height="9" rx="1.5" />
      <rect x="5" y="18" width="9" height="9" rx="1.5" />
      <path d="M18 22.5h9M22.5 18v9" />
    </>,
  ),
  seal: icon(
    <>
      <rect x="4" y="5" width="24" height="22" rx="1.5" />
      <path d="M4 16h24M16 5v22" />
      <circle cx="16" cy="16" r="4.5" />
    </>,
  ),
};
