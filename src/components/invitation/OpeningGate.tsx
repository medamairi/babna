"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { canUse3D, readDeviceSignals } from "@/lib/device";
import { ArchOpening2D } from "@/scenes/fallback-2d/ArchOpening2D";

// The 3D scene (Three.js + R3F) is only downloaded after the guest taps "open" (NF-01).
const DoorScene3D = dynamic(() => import("@/scenes/door-3d/DoorScene3D"), { ssr: false });

type Phase = "closed" | "opening-2d" | "opening-3d" | "open";

interface Props {
  title: string;
  /** Small line in the top glass chip (families, host), optional. */
  chip?: string;
  openLabel: string;
  hint: string;
  skipLabel: string;
  allow3D: boolean;
  /** 3D particles: gold dust, or confetti for parties. */
  particles?: "dust" | "confetti";
  songUrl?: string;
  songStart: number;
  /** Skip the gate entirely (editor preview). */
  bypass?: boolean;
  children: ReactNode;
}

/**
 * "L'invitation qu'on ouvre": the guest taps to open. The tap is also the user gesture that
 * lets the host's song start, which is how we respect browser autoplay rules.
 */
export function OpeningGate({
  title,
  chip,
  openLabel,
  hint,
  skipLabel,
  allow3D,
  particles = "dust",
  songUrl,
  songStart,
  bypass = false,
  children,
}: Props) {
  const [phase, setPhase] = useState<Phase>("closed");
  const audio = useRef<HTMLAudioElement>(null);

  const open = useCallback(() => {
    if (audio.current) {
      audio.current.currentTime = songStart;
      void audio.current.play().catch(() => undefined);
    }
    setPhase(allow3D && canUse3D(readDeviceSignals()) ? "opening-3d" : "opening-2d");
  }, [allow3D, songStart]);

  const done = useCallback(() => setPhase("open"), []);

  if (bypass) return <>{children}</>;

  return (
    <>
      {songUrl && <audio ref={audio} src={songUrl} preload="none" loop />}
      {phase === "open" ? (
        <div className="animate-[fadeIn_600ms_ease-out]">{children}</div>
      ) : (
        <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
          {phase === "opening-3d" ? (
            <DoorScene3D onDone={done} particles={particles} />
          ) : (
            <ArchOpening2D opening={phase === "opening-2d"} onDone={done} />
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
