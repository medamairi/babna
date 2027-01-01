"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * The phone menu. A native <details>, so it opens even before the scripts are ready. The header stays in place from one
 * page to the next, so nothing closed it after a link (Mohamed, Jan 1 2027): it now closes on a link, on a tap outside,
 * with Escape and on any change of page (the phone's back button).
 */
export function HeaderMenu({ label, children }: { label: string; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const path = usePathname();

  useEffect(() => {
    menu.current!.open = false;
  }, [path]);

  useEffect(() => {
    const el = menu.current!;
    // pointerdown, because iPhones send no click for a tap on plain text or background
    const outside = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) el.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !el.open) return;
      el.open = false;
      el.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <details
      ref={menu}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) e.currentTarget.open = false;
      }}
      className="group relative md:hidden"
    >
      <summary
        aria-label={label}
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full bg-nuit text-on-accent [&::-webkit-details-marker]:hidden"
      >
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 7h16M4 12h16M4 17h10" className="group-open:hidden" />
          <path d="M6 6l12 12M18 6L6 18" className="hidden group-open:block" />
        </svg>
      </summary>
      {children}
    </details>
  );
}
