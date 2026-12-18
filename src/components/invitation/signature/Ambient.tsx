"use client";

import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import type { SignatureStyle } from "@/lib/templates";
import d from "./doors.module.css";

type Kind = NonNullable<SignatureStyle["ambient"]>;

/** How many pieces each ambient draws: few, so a phone never works hard for decoration. */
const COUNT: Record<Exclude<Kind, "lattice">, number> = {
  petals: 12,
  fireflies: 16,
  balloons: 5,
  glints: 16,
  bokeh: 10,
};

const noop = () => () => {};

const BALLOONS = ["#F6C9B4", "#CDE8DF", "#D9CBEF", "#FBE7B8", "#F8D3DC", "#CFE2F3"];

/**
 * Something alive over the invitation after the opening (Dec 18 2026, Mohamed: "focus on animation and creativity
 * inside the template"): petals falling now and then, fireflies, balloons rising, sun glints, warm bokeh, or the
 * light of a moucharabieh drifting across the page. Drawn in CSS on a few elements (transform and opacity only, never
 * background-position: WebKit runs out of memory on tall pages), created after mount, nothing with reduced motion.
 * `contained` keeps it inside its parent (the opening's stage) instead of the screen.
 */
export function Ambient({
  kind,
  colors,
  folder,
  contained = false,
}: {
  kind: Kind;
  colors?: string[];
  /** Folder holding lattice.webp (lattice only). */
  folder?: string;
  contained?: boolean;
}) {
  // false on the server and with reduced motion: nothing is drawn until the page runs in a browser that allows motion
  const motion = useSyncExternalStore(
    noop,
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const items = useMemo(() => {
    if (kind === "lattice") return [];
    let seed = kind.length * 977 + 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const palette = colors?.length ? colors : kind === "balloons" ? BALLOONS : ["#FFFFFF"];
    return Array.from({ length: COUNT[kind] }, (_, i) => {
      const size =
        kind === "petals" ? 10 + rnd() * 10 : kind === "balloons" ? 34 + rnd() * 22 : kind === "bokeh" ? 26 + rnd() * 50 : 3 + rnd() * 4;
      return {
        left: `${rnd() * 100}%`,
        top: kind === "glints" || kind === "fireflies" || kind === "bokeh" ? `${8 + rnd() * 84}%` : undefined,
        width: size,
        height: kind === "petals" ? size * 0.72 : kind === "balloons" ? size * 1.2 : size,
        color: palette[i % palette.length],
        background: kind === "balloons" || kind === "petals" ? palette[i % palette.length] : undefined,
        animationDelay: `${(kind === "glints" || kind === "fireflies" ? rnd() * 6 : rnd() * 14).toFixed(2)}s`,
        animationDuration: `${(kind === "petals" ? 11 + rnd() * 8 : kind === "balloons" ? 16 + rnd() * 10 : kind === "bokeh" ? 14 + rnd() * 10 : 3 + rnd() * 4).toFixed(2)}s`,
        "--dx": `${((rnd() - 0.5) * 140).toFixed(0)}px`,
        "--dy": `${((rnd() - 0.5) * 90).toFixed(0)}px`,
        "--spin": `${((rnd() - 0.5) * 720).toFixed(0)}deg`,
      } as CSSProperties;
    });
  }, [kind, colors]);
  if (!motion) return null;
  return (
    <div className={d.ambient} data-kind={kind} data-contained={contained ? "" : undefined} aria-hidden>
      {kind === "lattice" && folder ? (
        // eslint-disable-next-line @next/next/no-img-element -- a light texture, decorative
        <img className={d.lattice} src={`${folder}/lattice.webp`} alt="" loading="lazy" />
      ) : (
        items.map((style, i) => <span key={i} style={style} />)
      )}
    </div>
  );
}
