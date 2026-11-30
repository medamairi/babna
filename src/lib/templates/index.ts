import { TEMPLATES } from "./catalogue";
import type { Palette, TemplateDefinition, ThemeKey } from "./types";

export { TEMPLATES };
export type { Palette, TemplateDefinition, ThemeKey };

export function getTemplate(code: string): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.code === code || t.slug === code);
}

export function templatesByTheme(theme: ThemeKey): TemplateDefinition[] {
  return TEMPLATES.filter((t) => t.theme === theme);
}

export const LAUNCH_TEMPLATES = TEMPLATES.filter((t) => t.launch);

/** CSS custom properties for one palette, applied on the invitation root element. */
export function paletteVars(p: Palette): Record<string, string> {
  return {
    "--inv-light": p.light,
    "--inv-sky": p.sky,
    "--inv-mid": p.mid,
    "--inv-deep": p.deep,
    "--inv-accent": p.accent,
    "--inv-ink": p.ink,
  };
}

/** HD layered illustration (390x844, GSAP-animatable layer ids) for the 9 launch templates. */
export function illustrationUrl(t: TemplateDefinition, paletteIndex: number): string | undefined {
  return t.launch ? `/templates/${t.code}/palette-${paletteIndex + 1}.svg` : undefined;
}
