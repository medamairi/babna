"use client";

import { ArchOpening2D } from "@/scenes/fallback-2d/ArchOpening2D";
import type { OpeningSceneProps } from "./shared";

/** "Bab": the Babna arch door (2D). On capable devices the gate swaps in the 3D door after the tap. */
export default function Door({ state, onOpen, onDone, title }: OpeningSceneProps) {
  return (
    <>
      <ArchOpening2D opening={state === "opening"} onDone={onDone} />
      {state === "closed" && (
        <button
          type="button"
          onClick={onOpen}
          aria-label={title}
          className="absolute top-1/2 left-1/2 h-[48dvh] max-h-[440px] w-[min(60vw,300px)] -translate-x-1/2 -translate-y-1/2 rounded-t-full"
        />
      )}
    </>
  );
}
