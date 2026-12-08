"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { OpeningKey } from "@/lib/openings";
import type { OpeningSceneProps } from "./shared";

export type { OpeningSceneProps, OpeningState } from "./shared";

/**
 * One chunk per opening: the invitation page only downloads the opening it uses (its cover is
 * server-rendered so the closed screen paints at once).
 */
export const OPENING_SCENES: Record<OpeningKey, ComponentType<OpeningSceneProps>> = {
  door: dynamic(() => import("./Door")),
  envelope: dynamic(() => import("./Envelope")),
  veil: dynamic(() => import("./Veil")),
  unfold: dynamic(() => import("./Unfold")),
  jasmine: dynamic(() => import("./Jasmine")),
  wave: dynamic(() => import("./Wave")),
  scratch: dynamic(() => import("./Scratch")),
  balloons: dynamic(() => import("./Balloons")),
  grid: dynamic(() => import("./Grid")),
  // The Signature gatefold lives in its own layout; elsewhere the seal falls back to the envelope.
  seal: dynamic(() => import("./Envelope")),
};
