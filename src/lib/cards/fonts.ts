import { fontVar } from "@/app/i/fonts";
import type { TemplateDefinition } from "@/lib/templates";

/** CSS font-family values for the card renderer, from the template's font pair (data-driven). */
export const cardFontVars = (t: TemplateDefinition) => ({
  display: fontVar(t.fonts.latin),
  arabic: fontVar(t.fonts.arabic),
  body: "var(--tf-outfit)",
});
