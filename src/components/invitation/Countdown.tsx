"use client";

import { useEffect, useState } from "react";
import { formatNumber, type Locale } from "@/lib/i18n/config";

interface Props {
  /** ISO date-time of the big day. */
  target: string;
  locale: Locale;
  units: { days: string; hours: string; minutes: string; seconds: string };
  today: string;
}

/** Live countdown in large figures (Western digits). Renders dashes on the server to avoid a time mismatch. */
export function Countdown({ target, locale, units, today }: Props) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const end = new Date(target).getTime();
  const left = now === null ? null : Math.max(0, end - now);
  if (left === 0) {
    return <p className="mt-10 text-4xl [font-family:var(--inv-heading)]">{today}</p>;
  }
  const parts: [number | null, string][] = [
    [left === null ? null : Math.floor(left / 86_400_000), units.days],
    [left === null ? null : Math.floor(left / 3_600_000) % 24, units.hours],
    [left === null ? null : Math.floor(left / 60_000) % 60, units.minutes],
    [left === null ? null : Math.floor(left / 1000) % 60, units.seconds],
  ];
  return (
    <div className="mt-10 grid grid-cols-2 gap-x-10 gap-y-7" role="timer" aria-live="off">
      {parts.map(([v, label], i) => (
        <div key={label} data-rv className={`inv-d${i + 1} text-center`}>
          <strong
            dir="ltr"
            className="block text-[5.5rem] leading-[0.9] font-normal tabular-nums [font-family:var(--inv-heading)]"
          >
            {v === null ? "–" : formatNumber(v, locale, { minimumIntegerDigits: 2, useGrouping: false })}
          </strong>
          <small className="inv-eyebrow">{label}</small>
        </div>
      ))}
    </div>
  );
}
