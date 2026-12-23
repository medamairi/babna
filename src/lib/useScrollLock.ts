"use client";

import { useEffect } from "react";

let locks = 0;

/**
 * Keeps the page behind a full-screen layer still while `active`. Layers can overlap (the editor's full-screen preview
 * holds an invitation whose own opening locks the page too), so they are counted: when each one saved and restored
 * `overflow` by itself, the last to leave could put back the other's "hidden", and the whole site stayed frozen until
 * it was reloaded (Dec 23 2026).
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (++locks === 1) document.documentElement.style.overflow = "hidden";
    return () => {
      if (--locks === 0) document.documentElement.style.overflow = "";
    };
  }, [active]);
}
