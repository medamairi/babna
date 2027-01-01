import type { TemplateDefinition, ThemeKey } from "@/lib/templates/types";

/**
 * Opening library (Dec 2026): how the invitation opens when the guest taps. The door is one choice
 * among nine; each template has a default and the host can switch it in the editor.
 * All openings are CSS/SVG (Scratch adds one small canvas), drawn in the template's palette,
 * light on every template, and loaded only for the opening in use.
 */
export const OPENING_KEYS = [
  "door",
  "envelope",
  "veil",
  "unfold",
  "jasmine",
  "wave",
  "scratch",
  "balloons",
  "grid",
  "seal",
] as const;

export type OpeningKey = (typeof OPENING_KEYS)[number];

export const isOpeningKey = (value: unknown): value is OpeningKey =>
  typeof value === "string" && (OPENING_KEYS as readonly string[]).includes(value);

/** Default opening of each template, chosen for its mood. The door stays on the "doorway" templates only. */
const TEMPLATE_OPENING: Record<string, OpeningKey> = {
  SG1: "seal", // Roses blanches: gatefold card, satin ribbon, wax seal
  SG2: "seal", // Magnolia: sealed envelope, pearl wax
  SG3: "seal", // Fleur d'oranger: gatefold card, gold wax
  SG4: "seal", // Pivoine: sealed envelope, rose-gold wax
  SG5: "seal", // Jasmin: gatefold card, sage wax
  SG6: "seal", // Jardin: sealed envelope, gold wax
  SG7: "seal", // Agrumes: gatefold card, sage wax
  SG8: "seal", // Horizon: access badge on a gold lanyard
  SG9: "seal", // Gala: art-deco sliding doors, gold seal
  SG10: "seal", // Émeraude: emerald gatefold card, gold wax
  SG11: "seal", // Bordeaux: burgundy envelope, gold wax
  SG12: "seal", // Rose rouge: ivory envelope, crimson wax
  SG13: "seal", // Palais: carved palace doors tied with a satin bow
  SG14: "seal", // Sidi Bou Saïd: whitewashed envelope, blue wax
  SG15: "seal", // Djerba: white envelope, blue wax
  SG16: "seal", // Sahara: sand envelope, sage wax
  SG17: "seal", // Dar: carved doors onto the medina patio
  SG20: "seal", // Nuit du henné: no opening, the page shows at once
  SG22: "seal", // L'écrin: Blender film, the ring box opens on two rings
  SG25: "seal", // Velours: the gold wax seal of the velvet envelope cracks
  SG26: "seal", // Cadre de musée: the camera walks up to the gilt frame
  SG27: "seal", // Marbre et or: the vellum slides off the card (no wax seal)
  SG28: "seal", // Côte italienne: the vellum slides off the card
  SG29: "seal", // Porcelaine bleue: the vellum slides off the card
  SG30: "seal", // Bohème: the vellum slides off the card
  SG31: "seal", // Jardin sous verre: the vellum slides off the card
  SG32: "seal", // Porte des roses: white doors in a wall of roses
  SG33: "seal", // Moucharabieh: lattice doors, sun shining through
  SG34: "seal", // Portail du jardin: iron gate onto a candlelit path
  SG35: "seal", // La porte aux ballons: the balloons float away
  SG36: "seal", // Souffle les bougies: blow out the candles
  SG37: "seal", // Bouteille à la mer: the cork pops, the scroll unrolls
  SG38: "seal", // Brocart d'or: the brocade envelope's flaps fold out onto the lake
  SG39: "seal", // Rivage du matin: the bow unties, the painted envelope opens onto the painted frame
  SG40: "seal", // Rivage au couchant: the same painted envelope at sunset
  SG41: "seal", // Rivage de nuit: the same painted envelope on a summer night
  SG42: "seal", // Sceau de minuit: ivory envelope, navy wax seal, navy card in a baroque gold frame
  SG43: "seal", // Point de cœur: an embroidery machine sews the date on linen, then the whole card appears
  SG44: "seal", // À la plume: a quill (or a reed pen in Arabic) dips into the ink and writes the invitation
  W1: "envelope", // Champagne: gold wax seal
  W2: "door", // Arche ivoire: the Babna arch
  W3: "veil", // Lune dorée
  W4: "door", // Sidi Bou Saïd doré
  W5: "envelope", // Satin & or
  W6: "envelope", // Monogramme doré: the seal carries the monogram
  W7: "veil", // Guirlandes dorées
  W8: "jasmine", // Eucalyptus
  W9: "veil", // Voile
  W10: "door", // Kairouan doré
  W11: "unfold", // Sahara doré
  J1: "wave", // Lagune
  J2: "unfold", // Olivier
  J3: "jasmine", // Jasmin
  J4: "door", // Sidi Bou
  J5: "wave", // Djerba
  J6: "wave", // Hammamet
  J7: "unfold", // Semaine de fête: one panel per day
  P1: "scratch", // Confetti
  P2: "balloons", // Ballons
  P3: "scratch", // Pop
  P4: "balloons", // Néon
  P5: "jasmine", // Aube
  C1: "grid", // Agora
  C2: "unfold", // Summit
  C3: "grid", // Corporate
  C4: "grid", // Tech
  C5: "envelope", // Gala doré
};

const THEME_OPENING: Record<ThemeKey, OpeningKey> = {
  mariage: "envelope",
  fiancailles: "jasmine",
  fetes: "balloons",
  entreprise: "grid",
};

export function defaultOpening(template: Pick<TemplateDefinition, "code" | "theme">): OpeningKey {
  return TEMPLATE_OPENING[template.code] ?? THEME_OPENING[template.theme];
}

/** The opening guests see: the host's choice, else the template's default. */
export function resolveOpening(
  template: Pick<TemplateDefinition, "code" | "theme">,
  chosen: string | undefined | null,
): OpeningKey {
  return isOpeningKey(chosen) ? chosen : defaultOpening(template);
}

/** Only the door has a 3D version (capable devices). */
export const has3D = (key: OpeningKey) => key === "door";

/** Initials shown on seals and covers ("A & Y", "L", "FT"). */
export function monogramOf(names: string[]): string {
  const initial = (s: string) => Array.from(s.trim())[0]?.toLocaleUpperCase() ?? "";
  const parts = names.map(initial).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  return parts.slice(0, 2).join(" & ");
}
