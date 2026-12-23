"use client";

import { useLayoutEffect } from "react";
import { THEME_KEY } from "@/lib/site/theme";

type Theme = "light" | "dark";
const phone = () => window.matchMedia("(prefers-color-scheme: dark)");
const phoneTheme = (): Theme => (phone().matches ? "dark" : "light");

function saved(): Theme | null {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

const apply = (t: Theme) => document.documentElement.setAttribute("data-theme", t);

/** Light/dark switch. Going back to the phone's own mode forgets the choice, so the site follows the phone again. */
export function ThemeToggle({ label }: { label: string }) {
  useLayoutEffect(() => {
    // The first page load is handled by the inline script; changing language rebuilds <html> without its attribute.
    const sync = () => apply(saved() ?? phoneTheme());
    sync();
    const media = phone();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const toggle = () => {
    const next: Theme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(next);
    try {
      if (next === phoneTheme()) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid size-11 place-items-center rounded-full border border-nuit/12 hover:border-bleu"
    >
      <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path className="light-only" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        <g className="dark-only">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
