import type { SignatureStyle, TemplateDefinition } from "./types";

/**
 * SG43 Point de coeur (Dec 24 2026), after a save-the-date video Mohamed made in another chat: close on cream linen, a
 * machine (Jan 1 2027) sews the date in gold and a small padded heart, then the camera steps back to the whole card:
 * initials in a laurel wreath, "Save the date", the names in gold silk, the date, a line of welcome and Sidi Bou Said
 * in back stitch, inside a thin burgundy border. Everything is embroidery of our own (stitch.ts, cloth.py, render.mjs):
 * no photo, no flower. The page goes on as linen panels held by a burgundy running stitch.
 */
const linen: SignatureStyle = {
  emblem: "heart",
  foil: ["#8A5F1E", "#C1913F", "#EBCB83"],
  calFrame: { kind: "cartouche" },
  paper: "#F6EEDF",
  ink: "#3B2A22",
  inkSoft: "#6B5546",
  gold: ["#8A5F1E", "#B5832F", "#D9B05C"],
  ribbon: "#7B1C32",
  ribbonEdge: "#A93A52",
  seal: "gold",
  sealInk: "#5B3A10",
  verse: "rum-21",
  swatches: ["#F1E6D2", "#C1913F", "#7B1C32", "#86AABA"],
  heart: "#8E2740",
  gate: "stitched",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Parisienne" },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [],
    print: [],
  },
};

export const STITCHED_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG43",
    slug: "point-de-coeur",
    name: "Point de cœur",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "point-de-coeur",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "A save-the-date embroidered on cream linen: an embroidery machine sews the couple's own date in gold, then the card appears with their initials in a laurel wreath and Sidi Bou Saïd in gold thread.",
    opening:
      "Cream linen on a slant under an embroidery machine. The camera moves in while it sews the date in gold, stitch by stitch, and the cloth turns straight; then a small heart, the machine lifts away and the camera steps back to the whole embroidered card.",
    fit: "Weddings and engagements announced early, handmade, tender and Tunisian",
    sort: 43,
    hq: [0],
    palettes: [
      {
        name: "Lin & or",
        light: "#F6EEDF",
        sky: "#EFE3CC",
        mid: "#D9B05C",
        deep: "#7B1C32",
        accent: "#B5832F",
        ink: "#3B2A22",
      },
    ],
    layout: "signature",
    signature: linen,
  },
];
