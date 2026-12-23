import { fontVar } from "@/app/i/fonts";
import type { TemplateDefinition } from "@/lib/templates";

/**
 * Gift card in the template's own artwork (Dec 23 2026, Mohamed: related to the template, printable, like a
 * traditional paper invitation, no QR code). A5 portrait at 300 dpi; the picture carries 3 mm of bleed on each side
 * for the print shop. Data-driven: a template gets its card from its entry below, the paper itself is made by
 * design/signature/_generator/card/paper_cards.py. Templates without an entry keep the plain card of draw.ts.
 */
interface ArtSpec {
  /** Paper of the card, 1819 x 2551 px with the bleed. */
  image: string;
  /** Where the words go, in pixels of that picture: x, y, width, height. */
  text: [number, number, number, number];
  /** Narrower width for the first lines (bismillah, families), beside corner flowers. */
  topWidth?: number;
  /** Narrower width for the last lines (date, place), between flowers at the foot. */
  bottomWidth?: number;
  ink: string;
  gold: string;
}

/** By template code, then palette index. */
const ART: Record<string, ArtSpec[]> = {
  SG38: [{ image: "/signature/card/brocart-bordeaux.webp", text: [310, 290, 1200, 1490], topWidth: 820, ink: "#4A1620", gold: "#8A6432" }],
  SG39: [{ image: "/signature/card/rivage-matin.webp", text: [385, 300, 1050, 1290], bottomWidth: 700, ink: "#23465F", gold: "#8A6A2E" }],
  SG36: [{ image: "/signature/card/bougies.webp", text: [260, 1190, 1300, 1130], ink: "#3B3330", gold: "#8A6432" }],
};

export interface CardArt extends ArtSpec {
  /** CSS font-family values. */
  fonts: { frDisplay: string; arDisplay: string; frText: string; frDate: string; arText: string; verse: string };
  /** Bismillah at the top when the host has not chosen (their "no verse" always wins). */
  bismillah: boolean;
}

/** The card's paper and lettering for a template and palette, or undefined when it has none yet. */
export function cardArt(t: TemplateDefinition, paletteIndex: number): CardArt | undefined {
  const spec = ART[t.code]?.[paletteIndex];
  if (!spec || !t.signature) return undefined;
  return {
    ...spec,
    bismillah: t.signature.verse !== "none",
    fonts: {
      frDisplay: fontVar(t.signature.fonts.frDisplay),
      arDisplay: fontVar(t.signature.fonts.arDisplay),
      frText: "var(--tf-cormorant)",
      // Cormorant's old-style figures print "10" like "IO": dates use a serif with full-height figures
      frDate: "var(--tf-instrument)",
      arText: "var(--tf-amiri)",
      verse: "var(--tf-amiri-quran)",
    },
  };
}
