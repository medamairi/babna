"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { canUse3D, readDeviceSignals } from "@/lib/device";
import type { BakedDoor } from "@/lib/door-models";
import { has3D, type OpeningKey } from "@/lib/openings";
import { OPENING_SCENES } from "@/scenes/openings";

// The 3D scene (Three.js + R3F) is only downloaded after the guest taps "open" (NF-01).
const DoorScene3D = dynamic(() => import("@/scenes/door-3d/DoorScene3D"), { ssr: false });
const DoorSceneBaked = dynamic(() => import("@/scenes/door-3d/DoorSceneBaked"), { ssr: false });

type Phase = "closed" | "opening" | "opening-3d" | "open";

export interface CoverLanguage {
  code: string;
  label: string;
  href: string;
  current: boolean;
}

interface Props {
  title: string;
  /** Small line in the top glass chip (families, host), optional. */
  chip?: string;
  openLabel: string;
  hint: string;
  skipLabel: string;
  /** Which opening plays (host's choice or the template's default). */
  opening: OpeningKey;
  /** Initials for seals and covers. */
  monogram: string;
  /** First date, formatted (Western digits). */
  date?: string;
  labels: { seal: string; scratch: string; saveTheDate: string; language: string };
  /** Language choice on the cover when the invitation has two languages. */
  languages?: CoverLanguage[];
  allow3D: boolean;
  /** HQ door modelled in Blender: its closed still is the cover, its baked model plays the opening. */
  baked?: BakedDoor;
  /** 3D particles: gold dust, or confetti for parties. */
  particles?: "dust" | "confetti";
  songUrl?: string;
  songStart: number;
  /** Skip the gate entirely (editor preview). */
  bypass?: boolean;
  /** Fill the parent instead of the viewport (editor's phone preview). */
  contained?: boolean;
  children: ReactNode;
}

/**
 * "L'invitation qu'on ouvre": the guest opens the invitation with a gesture (tap the seal, scratch the
 * date, tap the door...). The gesture is also what lets the host's song start, which is how we respect
 * browser autoplay rules. Every opening has a skip link and respects reduced motion.
 */
export function OpeningGate({
  title,
  chip,
  openLabel,
  hint,
  skipLabel,
  opening,
  monogram,
  date,
  labels,
  languages,
  allow3D,
  baked,
  particles = "dust",
  songUrl,
  songStart,
  bypass = false,
  contained = false,
  children,
}: Props) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [coverGone, setCoverGone] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const primed = useRef(false);

  const prime = useCallback(() => {
    if (primed.current || !audio.current) return;
    primed.current = true;
    audio.current.currentTime = songStart;
    void audio.current.play().catch(() => {
      primed.current = false;
    });
  }, [songStart]);

  const open = useCallback(() => {
    prime();
    const can3D = has3D(opening) && allow3D && canUse3D(readDeviceSignals());
    // Without 3D, the HQ door still simply fades onto the page (no switch to the drawn door).
    setPhase((p) => (p !== "closed" ? p : can3D ? "opening-3d" : baked && opening === "door" ? "open" : "opening"));
  }, [allow3D, baked, opening, prime]);

  const done = useCallback(() => setPhase("open"), []);
  const hideCover = useCallback(() => setCoverGone(true), []);
  const hq = baked && opening === "door" ? baked : undefined;

  if (bypass) return <>{children}</>;

  const Scene = OPENING_SCENES[opening];
  const height = contained ? "h-[700px]" : "min-h-dvh";

  return (
    <>
      {songUrl && <audio ref={audio} src={songUrl} preload="none" loop />}
      {phase === "open" ? (
        <div className="motion-safe:animate-[fadeIn_600ms_ease-out]">{children}</div>
      ) : (
        <div
          className={`relative flex ${height} flex-col items-center justify-center overflow-hidden px-6 text-center`}
        >
          {hq && (phase === "closed" || (phase === "opening-3d" && !coverGone)) && (
            // eslint-disable-next-line @next/next/no-img-element -- still of the HQ door, shown until the 3D takes over
            <img
              src={hq.cover}
              alt=""
              fetchPriority="high"
              onClick={open}
              className="absolute inset-0 h-full w-full cursor-pointer object-cover motion-safe:animate-[fadeIn_700ms_ease-out]"
            />
          )}
          {phase === "opening-3d" && hq ? (
            <DoorSceneBaked modelUrl={hq.model} onReady={hideCover} onDone={done} />
          ) : phase === "opening-3d" ? (
            <DoorScene3D onDone={done} particles={particles} />
          ) : hq && phase === "closed" ? null : (
            <Scene
              state={phase === "opening" ? "opening" : "closed"}
              onOpen={open}
              onDone={done}
              onPrime={prime}
              monogram={monogram}
              title={title}
              date={date}
              labels={labels}
            />
          )}
          {phase === "closed" && (
            <>
              <p className="inv-glass absolute inset-x-6 top-[max(1.5rem,env(safe-area-inset-top))] z-10 mx-auto w-fit max-w-full truncate rounded-full px-5 py-2 text-base [font-family:var(--inv-heading)] motion-safe:animate-[fadeIn_900ms_ease-out_both]">
                {chip ?? title}
              </p>
              <div className="inv-glass relative z-10 mt-auto mb-[max(2rem,env(safe-area-inset-bottom))] flex w-full max-w-sm flex-col items-center gap-3 rounded-[2rem] px-6 py-5 motion-safe:animate-[fadeIn_900ms_ease-out_400ms_both]">
                {chip && (
                  <p
                    className="text-4xl leading-tight [font-family:var(--inv-heading)]"
                    style={{ color: "var(--inv-deep)" }}
                  >
                    {title}
                  </p>
                )}
                {languages && languages.length > 1 && (
                  <nav aria-label={labels.language} className="flex rounded-full bg-white/60 p-1 text-sm">
                    {languages.map((l) => (
                      <a
                        key={l.code}
                        href={l.href}
                        hrefLang={l.code}
                        lang={l.code}
                        aria-current={l.current ? "true" : undefined}
                        className={`rounded-full px-4 py-1 transition ${l.current ? "text-white shadow-sm" : "opacity-70 hover:opacity-100"}`}
                        style={l.current ? { background: "var(--inv-deep)" } : undefined}
                      >
                        {l.label}
                      </a>
                    ))}
                  </nav>
                )}
                <button
                  type="button"
                  onClick={open}
                  style={{ background: "var(--inv-ink)" }}
                  className="rounded-full px-8 py-3 text-lg font-medium text-white shadow-md transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--inv-deep)]"
                >
                  {openLabel}
                </button>
                {songUrl && <p className="text-sm opacity-75">{hint}</p>}
              </div>
            </>
          )}
          {phase !== "closed" && (
            <button type="button" onClick={done} className="absolute bottom-6 z-10 text-sm underline opacity-70">
              {skipLabel}
            </button>
          )}
        </div>
      )}
    </>
  );
}
