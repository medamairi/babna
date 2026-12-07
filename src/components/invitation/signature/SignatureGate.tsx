"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import s from "./signature.module.css";

interface Props {
  /** gatefold: two panels tied by a ribbon. envelope: a pointed flap sealed with wax, the envelope slides away. */
  kind?: "gatefold" | "envelope";
  /** Botanical cut-outs printed on each panel of the card (server-rendered). */
  left: ReactNode;
  right: ReactNode;
  /** Text above the seal (kicker, names, date). */
  top: ReactNode;
  monogram: string;
  sealSrc: string;
  sealLabel: string;
  hint: string;
  skipLabel: string;
  languages?: { code: string; label: string; href: string; current: boolean }[];
  languageLabel: string;
  songUrl?: string;
  songStart: number;
  /** Editor preview without the card. */
  bypass?: boolean;
  /** Fill the parent (editor phone frame) instead of the screen. */
  contained?: boolean;
  children: ReactNode;
}

type State = "closed" | "opening" | "open";

/**
 * Signature opening: a gatefold card tied with a satin ribbon and closed by a wax seal with the couple's
 * initials. Tapping the seal (which also starts the host's song, as browsers require a gesture) cracks it,
 * the two panels swing open and the invitation, already underneath, shows through. The envelope variant lifts
 * a pointed flap and slides the envelope down, so the invitation reads as the card pulled out of it. CSS only.
 */
export function SignatureGate({
  kind = "gatefold",
  left,
  right,
  top,
  monogram,
  sealSrc,
  sealLabel,
  hint,
  skipLabel,
  languages,
  languageLabel,
  songUrl,
  songStart,
  bypass = false,
  contained = false,
  children,
}: Props) {
  const [state, setState] = useState<State>(bypass ? "open" : "closed");
  const audio = useRef<HTMLAudioElement>(null);

  // The page stays still under the closed card.
  useEffect(() => {
    if (contained || state === "open") return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [contained, state]);

  useEffect(() => {
    if (state !== "opening") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setState("open"), reduced ? 50 : 2700);
    return () => window.clearTimeout(id);
  }, [state]);

  const open = useCallback(() => {
    if (audio.current) {
      audio.current.currentTime = songStart;
      void audio.current.play().catch(() => {});
    }
    setState((st) => (st === "closed" ? "opening" : st));
  }, [songStart]);

  return (
    <>
      {songUrl && <audio ref={audio} src={songUrl} preload="none" loop />}
      {children}
      {state !== "open" && (
        <div className={s.gate} data-kind={kind} data-state={state} data-contained={contained ? "" : undefined}>
          <div className={s.gateInner}>
            {kind === "envelope" ? (
              <div className={s.env}>
                <span className={s.envBottom} />
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
                <span className={s.envShadow} />
                <div className={s.envFlap}>
                  <span className={s.envFlapFront}>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                      <polyline points="3,0 50,94 97,0" />
                    </svg>
                  </span>
                  <span className={s.envFlapBack} />
                </div>
              </div>
            ) : (
              <>
                <div className={`${s.flap} ${s.flapL}`}>
                  <span className={s.frame} />
                  {left}
                  <span className={s.ribbon} />
                </div>
                <div className={`${s.flap} ${s.flapR}`}>
                  <span className={s.frame} />
                  {right}
                  <span className={s.ribbon} />
                </div>
              </>
            )}
            <div className={s.gateTop}>{top}</div>
            <button
              type="button"
              className={s.seal}
              onClick={open}
              aria-label={sealLabel}
              disabled={state !== "closed"}
            >
              {(["a", "b"] as const).map((h) => (
                <span key={h} className={s.half} data-half={h}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- wax seal render, tiny and above the fold */}
                  <img src={sealSrc} alt="" fetchPriority="high" />
                  <span className={s.mono} aria-hidden>
                    {monogram}
                  </span>
                </span>
              ))}
            </button>
            <p className={s.gateHint}>{hint}</p>
            {languages && languages.length > 1 && state === "closed" && (
              <nav className={s.langs} aria-label={languageLabel}>
                {languages.map((l) => (
                  <a
                    key={l.code}
                    href={l.href}
                    hrefLang={l.code}
                    lang={l.code}
                    aria-current={l.current ? "true" : undefined}
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
            )}
            {state === "opening" && (
              <button type="button" className={s.skip} onClick={() => setState("open")}>
                {skipLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
