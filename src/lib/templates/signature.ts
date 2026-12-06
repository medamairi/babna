import type { SignatureStyle, TemplateDefinition } from "./types";

/**
 * Signature collection (Dec 2026, Mohamed: "fewer templates, but top quality"). Hand-tuned, not generated.
 * Flowers are Pierre-Joseph and Henry Joseph Redouté watercolours (public domain / CC0 scans, credits in
 * public/signature/CREDITS.md), cut out by design/signature/_generator/cutout.py.
 */

const rosesBlanches: SignatureStyle = {
  paper: "#F7F1E6",
  ink: "#3A3027",
  inkSoft: "#6E6155",
  gold: ["#7A5A2B", "#B8914F", "#E6C98C"],
  ribbon: "#EFE1D2",
  ribbonEdge: "#CDB39A",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "rum-21",
  swatches: ["#EADBC8", "#D9C3A0", "#C6CDBA", "#E7CFC5"],
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  flora: {
    coverLeft: [
      { src: "rose-alba", w: 200, left: -95, top: -70, rot: 150 },
      {
        src: "jasmine",
        w: 170,
        left: -40,
        bottom: -30,
        rot: 18,
        filter: "saturate(.75) brightness(1.18) contrast(.9)",
      },
    ],
    coverRight: [
      { src: "rose-damascena", w: 240, right: -80, bottom: -60, rot: -12 },
      { src: "rose-muscosa", w: 130, right: -55, top: -60, rot: 210 },
    ],
    heroTop: [
      { src: "rose-damascena", w: 250, right: -120, top: -150, rot: 215, sway: 11 },
      { src: "rose-alba", w: 230, right: -10, top: -175, rot: 186, sway: 10 },
      {
        src: "jasmine",
        w: 150,
        left: 95,
        top: -150,
        rot: 178,
        sway: 9,
        filter: "saturate(.75) brightness(1.18) contrast(.9)",
      },
      { src: "rose-indica", w: 220, left: -110, top: -130, rot: 148, sway: 12 },
    ],
    heroBottom: [
      { src: "rose-alba", w: 220, left: -70, bottom: -90, rot: 28, sway: 11 },
      { src: "rose-muscosa", w: 160, right: -70, bottom: -60, rot: -30, sway: 9 },
    ],
    calendar: [{ src: "rose-indica", w: 140, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [
      {
        src: "jasmine",
        w: 130,
        left: -60,
        top: 20,
        rot: 40,
        sway: 9,
        filter: "saturate(.75) brightness(1.18) contrast(.9)",
      },
    ],
    dress: [{ src: "rose-muscosa", w: 120, right: -85, top: -40, rot: -40, sway: 10 }],
    closing: [
      { src: "rose-alba", w: 230, left: -40, bottom: -30, rot: 12, sway: 10 },
      { src: "rose-indica", w: 190, right: -50, bottom: -50, rot: -18, sway: 12 },
      {
        src: "jasmine",
        w: 120,
        right: 60,
        bottom: -30,
        rot: -35,
        sway: 8,
        filter: "saturate(.75) brightness(1.18) contrast(.9)",
      },
    ],
  },
};

export const SIGNATURE_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG1",
    slug: "roses-blanches",
    name: "Roses blanches",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "roses-blanches",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Ivory cotton paper, Redouté white roses and jasmine, gold foil calligraphy, Quran verse and both families.",
    opening:
      "A gatefold card tied with a satin ribbon and a gold wax seal with the couple's initials: the seal cracks, the card opens.",
    fit: "Weddings and engagements, from the kteb to the soirée",
    sort: 0,
    hq: [0],
    palettes: [
      {
        name: "Ivoire & or",
        light: "#F7F1E6",
        sky: "#EFE1D2",
        mid: "#E6C98C",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#3A3027",
      },
    ],
    layout: "signature",
    signature: rosesBlanches,
  },
];
