/**
 * Templates whose door was modelled and lit in Blender (light baked into the textures, see
 * docs/decisions.md). Files live in public/models/door/<CODE>-<palette>.glb with a still of the closed
 * door as <CODE>-<palette>.webp. The model is only fetched after the guest taps "open".
 */
const BAKED: Record<string, readonly number[]> = {
  W2: [0],
};

export interface BakedDoor {
  model: string;
  cover: string;
}

export function bakedDoor(code: string, paletteIndex: number): BakedDoor | undefined {
  if (!BAKED[code]?.includes(paletteIndex)) return undefined;
  const base = `/models/door/${code}-${paletteIndex + 1}`;
  return { model: `${base}.glb`, cover: `${base}.webp` };
}
