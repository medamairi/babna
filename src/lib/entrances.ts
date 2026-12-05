import { defaultOpening, type OpeningKey } from "./openings";
import type { TemplateDefinition } from "./templates/types";

/**
 * The cinematic 3D entrance (Dec 2026): each launch template has a door modelled and lit in Blender
 * (scripts/blender/entrance.py), with the light baked into its textures. Files live in
 * public/models/entrance/<CODE>-<palette>.glb, with a still of the closed door as <CODE>-<palette>.webp.
 * The model is only fetched after the guest taps "open" (the invitation page stays light).
 */
const ENTRANCES = new Set(["W1", "W2", "W3", "W4", "J1", "J2", "J7", "P1", "P2", "C1", "C2", "C3"]);

export interface Entrance {
  model: string;
  cover: string;
}

export function entranceFiles(code: string, paletteIndex: number): Entrance | undefined {
  if (!ENTRANCES.has(code) || paletteIndex < 0 || paletteIndex > 2) return undefined;
  const base = `/models/entrance/${code}-${paletteIndex + 1}`;
  return { model: `${base}.glb`, cover: `${base}.webp` };
}

/**
 * Which entrance a guest gets: the door opening always uses the HQ door when the template has one;
 * Prestige invitations also get it in place of the template's own opening. A host who picked another
 * opening (envelope, veil...) keeps it.
 */
export function entranceFor(
  template: Pick<TemplateDefinition, "code" | "theme">,
  paletteIndex: number,
  opening: OpeningKey,
  plan: "essentiel" | "premium" | "prestige",
): Entrance | undefined {
  const files = entranceFiles(template.code, paletteIndex);
  if (!files) return undefined;
  if (opening === "door") return files;
  return plan === "prestige" && opening === defaultOpening(template) ? files : undefined;
}
