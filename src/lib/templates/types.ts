import type { EventTypeKey } from "@/lib/content/schemas";

export type ThemeKey = "mer" | "nature" | "ciel" | "minimal" | "fetes" | "lieux";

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
  dark: boolean;
  scene: string;
  fonts: { latin: string; arabic: string };
  eventTypes: EventTypeKey[];
  idea: string;
  opening: string;
  palettes: Palette[];
}
