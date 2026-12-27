import { fontVar } from "@/app/i/fonts";
import type { TemplateDefinition } from "@/lib/templates";

/**
 * Gift card in the template's own artwork (Dec 23 2026, Mohamed: related to the template, printable, like a
 * traditional paper invitation, no QR code). A5 portrait at 300 dpi; the picture carries 3 mm of bleed on each side
 * for the print shop. Data-driven: a template gets its card from its entry below, the paper itself is made by
 * design/signature/_generator/card/paper_cards.py. Templates without an entry keep the plain card of draw.ts.
 */
interface ArtSpec {
  /** Where the words go, in pixels of the paper (1819 x 2551 with the bleed): x, y, width, height. */
  text: [number, number, number, number];
  /** Narrower width for the first lines (bismillah, families), beside corner flowers. */
  topWidth?: number;
  /** Narrower width for the last lines (date, place), between flowers at the foot. */
  bottomWidth?: number;
  /** Ink of the words when they lie on an ivory sheet although the palette is dark. */
  ink?: string;
}

/** Under a scene at the head of the card. */
const UNDER_WINDOW: ArtSpec = { text: [270, 1140, 1280, 1230] };
/** Flowers on two opposite corners. */
const CORNERS: ArtSpec = { text: [270, 400, 1280, 1750], topWidth: 800, bottomWidth: 800 };
/** Sheet lying on a cloth or a table. */
const SHEET: ArtSpec = { text: [330, 400, 1160, 1750], topWidth: 760, bottomWidth: 760 };

/** By template code; every palette of a template shares the same places. */
const ART: Record<string, ArtSpec> = {
  SG1: CORNERS,
  SG2: { text: [270, 260, 1280, 1640], bottomWidth: 900 },
  SG3: { text: [270, 420, 1280, 1850], topWidth: 700 },
  SG4: CORNERS,
  SG5: UNDER_WINDOW,
  SG8: { text: [270, 300, 1280, 1620] },
  SG9: { text: [290, 400, 1240, 1750] },
  SG10: { ...SHEET, ink: "#163A2E" },
  SG11: { ...SHEET, ink: "#4B1420" },
  SG12: { text: [330, 460, 1160, 1380], topWidth: 800, bottomWidth: 760 },
  SG13: { text: [470, 420, 880, 1700] },
  SG14: { text: [390, 300, 1040, 1320] },
  SG15: { text: [270, 260, 1280, 1380] },
  SG16: { text: [270, 260, 1280, 1130] },
  SG17: UNDER_WINDOW,
  SG20: { ...CORNERS, topWidth: 760, bottomWidth: 760 },
  SG22: { text: [270, 1190, 1280, 1190] },
  SG25: SHEET,
  SG26: { text: [370, 420, 1080, 1700] },
  SG27: SHEET,
  SG28: SHEET,
  SG29: SHEET,
  SG30: { ...SHEET, text: [390, 400, 1060, 1750], topWidth: 720 },
  SG31: SHEET,
  SG32: UNDER_WINDOW,
  SG33: SHEET,
  SG34: UNDER_WINDOW,
  SG35: { text: [300, 1120, 1220, 1250] },
  SG36: { text: [260, 1190, 1300, 1130] },
  SG37: UNDER_WINDOW,
  SG38: { text: [310, 290, 1200, 1490], topWidth: 820, ink: "#4A1620" },
  SG39: { text: [385, 300, 1050, 1290], bottomWidth: 700 },
  SG40: { text: [385, 300, 1050, 1290], bottomWidth: 700 },
  SG41: { text: [500, 570, 820, 1200], bottomWidth: 680, ink: "#1E3230" },
  SG42: { text: [330, 380, 1160, 1800] },
  SG43: { text: [290, 330, 1240, 1400], topWidth: 900 },
  SG44: { text: [260, 330, 1300, 1330], topWidth: 900 },
};

/** Gold ink that reads on ivory, for the sheets of the dark palettes. */
const GOLD_ON_IVORY = "#8A6432";

export interface CardArt extends Pick<ArtSpec, "text" | "topWidth" | "bottomWidth"> {
  /** Paper of the card, with the bleed. */
  image: string;
  ink: string;
  gold: string;
  /** CSS font-family values. */
  fonts: { frDisplay: string; arDisplay: string; frText: string; frDate: string; arText: string; verse: string };
  /** Bismillah at the top when the host has not chosen (their "no verse" always wins). */
  bismillah: boolean;
}

/** The card's paper and lettering for a template and palette, or undefined when it has none yet. */
export function cardArt(t: TemplateDefinition, paletteIndex: number): CardArt | undefined {
  const spec = ART[t.code];
  if (!spec || !t.signature || !t.palettes[paletteIndex]) return undefined;
  const { text, topWidth, bottomWidth } = spec;
  const sg = { ...t.signature, ...t.signature.variants?.[paletteIndex - 1]?.colours };
  const darkPalette = (sg.tone ?? "light") === "dark";
  const pro = Boolean(sg.fonts.frText);
  return {
    text,
    topWidth,
    bottomWidth,
    image: `/signature/card/${t.code}-${paletteIndex + 1}.webp`,
    ink: (darkPalette && spec.ink) || sg.ink,
    gold: !darkPalette ? sg.gold[0] : spec.ink ? GOLD_ON_IVORY : sg.gold[1],
    bismillah: sg.verse !== "none",
    fonts: {
      frDisplay: fontVar(sg.fonts.frDisplay),
      arDisplay: fontVar(sg.fonts.arDisplay),
      frText: pro ? fontVar(sg.fonts.frText!) : "var(--tf-cormorant)",
      // Cormorant's old-style figures print "10" like "IO": dates use a serif with full-height figures
      frDate: pro ? fontVar(sg.fonts.frText!) : "var(--tf-instrument)",
      arText: sg.fonts.arText ? fontVar(sg.fonts.arText) : "var(--tf-amiri)",
      verse: "var(--tf-amiri-quran)",
    },
  };
}
