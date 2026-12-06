"use client";

import { useEffect, useState } from "react";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import s from "./signature.module.css";

interface Props {
  target: string;
  locale: Locale;
  units: { days: string; hours: string; minutes: string; seconds: string };
  today: string;
}

/** Quiet countdown in Garamond figures (Western digits); dashes until the browser takes over. */
export function SignatureCountdown({ target, locale, units, today }: Props) {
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
  const left = now === null ? null : Math.max(0, new Date(target).getTime() - now);
  if (left === 0) return <p className={s.title}>{today}</p>;
  const parts: [number | null, string][] = [
    [left === null ? null : Math.floor(left / 86_400_000), units.days],
    [left === null ? null : Math.floor(left / 3_600_000) % 24, units.hours],
    [left === null ? null : Math.floor(left / 60_000) % 60, units.minutes],
    [left === null ? null : Math.floor(left / 1000) % 60, units.seconds],
  ];
  return (
    <div className={s.count} role="timer" aria-live="off">
      {parts.map(([v, label]) => (
        <div key={label}>
          <strong dir="ltr">
            {v === null ? "–" : formatNumber(v, locale, { minimumIntegerDigits: 2, useGrouping: false })}
          </strong>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}
