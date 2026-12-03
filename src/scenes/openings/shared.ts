"use client";

import { useEffect } from "react";

export type OpeningState = "closed" | "opening";

/** What every opening scene receives from the gate. */
export interface OpeningSceneProps {
  /** "closed": the cover idles and waits. "opening": the scene plays, then calls onDone. */
  state: OpeningState;
  /** Ask the gate to open (tap on the seal, scratch finished...). Starts the host's song. */
  onOpen: () => void;
  /** The scene has finished: show the invitation. */
  onDone: () => void;
  /** First touch on an interactive cover (scratch): unlocks audio without opening yet. */
  onPrime: () => void;
  /** Initials for seals and covers ("A & Y"). */
  monogram: string;
  /** Names or event name. */
  title: string;
  /** First date of the event, already formatted with Western digits. */
  date?: string;
  labels: { seal: string; scratch: string; saveTheDate: string };
}

/** Calls onDone after the scene's length, or almost at once when the guest prefers reduced motion. */
export function useOpeningTimer(state: OpeningState, ms: number, onDone: () => void) {
  useEffect(() => {
    if (state !== "opening") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(onDone, reduced ? 50 : ms);
    return () => clearTimeout(id);
  }, [state, ms, onDone]);
}

/** Small deterministic random generator so server and browser draw the same scene. */
export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
