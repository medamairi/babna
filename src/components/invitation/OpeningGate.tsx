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
  openLabel: string;
  hint: string;
  skipLabel: string;
  allow3D: boolean;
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
  openLabel,
  hint,
  skipLabel,
  allow3D,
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
            <DoorScene3D onDone={done} />
          ) : (
            <ArchOpening2D opening={phase === "opening-2d"} onDone={done} />
          )}
          {phase === "closed" && (
            <div className="relative z-10 mt-auto mb-16 flex flex-col items-center gap-3">
              <p className="text-3xl [font-family:var(--inv-heading)]" style={{ color: "var(--inv-deep)" }}>
                {title}
              </p>
              <button
                type="button"
                onClick={open}
                className="rounded-full px-8 py-3 text-lg font-medium text-white shadow-lg"
                style={{ background: "var(--inv-deep)" }}
              >
                {openLabel}
              </button>
              <p className="text-sm opacity-70">{hint}</p>
            </div>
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
