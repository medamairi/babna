import type { EventTypeKey } from "@/lib/content/schemas";

/** Catalogue groups of the light library v4. */
export type ThemeKey = "mariage" | "fiancailles" | "fetes" | "entreprise";

export interface Palette {
  name: string;
  light: string;
  sky: string;
  mid: string;
  deep: string;
  accent: string;
  ink: string;
}

export interface TemplateDefinition {
  code: string;
  slug: string;
  name: string;
  theme: ThemeKey;
  launch: boolean;
  /** Always false since v4: every template is light and eye-friendly. */
  dark: boolean;
  /** Scene function in the design library (also the animated SVG in public/templates). */
  scene: string;
  /** Occasion the design was made for (wedding, kteb, khotba, henna, week, birthday, party, baby, conference, gala). */
  event: string;
  fonts: { latin: string; arabic: string };
  /** Event types the editor can use it for today. Empty = coming soon (corporate). */
  eventTypes: EventTypeKey[];
  idea: string;
  opening: string;
  fit: string;
  sort: number;
  /** Palette indexes (0-based) that have an HQ illustration in public/templates-hq. */
  hq: number[];
  palettes: Palette[];
}
