import { defaultOpening, type OpeningKey } from "./openings";
import type { TemplateDefinition } from "./templates/types";

/**
 * The cinematic 3D entrance (Dec 2026): each launch template has an entrance (door, sliding glass doors,
 * curtain or envelope) modelled and lit in Blender (scripts/blender/entrance.py), with the light baked
 * into its textures. Files live in public/models/entrance/<CODE>-<palette>.glb, with a still of its first
 * frame as <CODE>-<palette>.webp.
 * The model is only fetched after the guest taps "open" (the invitation page stays light).
 */
export type EntranceKind = "door" | "sliding" | "curtain" | "envelope";

/** The entrance each launch template plays (more variety than a door everywhere, Mohamed 2026-12-06). */
export const ENTRANCE_KIND: Record<string, EntranceKind> = {
  W1: "envelope",
  W2: "door",
  W3: "envelope",
  W4: "door",
  J1: "envelope",
  J2: "envelope",
  J7: "door",
  P1: "curtain",
  P2: "curtain",
  C1: "sliding",
  C2: "sliding",
  C3: "sliding",
};

/** The host's opening choice that this entrance replaces with its HQ version, on any plan. */
const MATCHING_OPENING: Record<EntranceKind, OpeningKey> = {
  door: "door",
  sliding: "door",
  envelope: "envelope",
  curtain: "veil",
};

export interface Entrance {
  model: string;
  cover: string;
  kind: EntranceKind;
}

export function entranceFiles(code: string, paletteIndex: number): Entrance | undefined {
  const kind = ENTRANCE_KIND[code];
  if (!kind || paletteIndex < 0 || paletteIndex > 2) return undefined;
  const base = `/models/entrance/${code}-${paletteIndex + 1}`;
  return { model: `${base}.glb`, cover: `${base}.webp`, kind };
}

/**
 * Which entrance a guest gets: a host who picked the opening this entrance stands for (door, envelope,
 * veil for the curtain) gets the HQ version on any plan; Prestige invitations also get it in place of the
 * template's own opening. A host who picked another opening keeps it.
 */
export function entranceFor(
  template: Pick<TemplateDefinition, "code" | "theme">,
  paletteIndex: number,
  opening: OpeningKey,
  plan: "essentiel" | "premium" | "prestige",
): Entrance | undefined {
  const files = entranceFiles(template.code, paletteIndex);
  if (!files) return undefined;
  if (opening === MATCHING_OPENING[files.kind]) return files;
  return plan === "prestige" && opening === defaultOpening(template) ? files : undefined;
}
