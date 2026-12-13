import type { SignatureStyle, TemplateDefinition } from "./types";

/**
 * Photographic templates (Dec 13 2026). Mohamed's realism brief, after Inviteness and ChungDoi: the invitation must
 * look like a photographed object, not an app. Every image is a photograph (Canva AI photos he approved, cut into
 * layers by design/signature/_generator/velours_assets.py), the page is built in three depth layers (blurred photo,
 * cotton-paper panels with deckled edges and a contact shadow, sharp flowers over their edges) and the couple's
 * photo always sits in a physical print.
 */

const velours: SignatureStyle = {
  emblem: "rose",
  calFrame: {
    kind: "cartouche",
    flora: [
      { src: "pe-blush", w: 118, left: -52, top: -46, rot: -14 },
      { src: "pe-wine", w: 104, right: -46, bottom: -40, rot: 18 },
    ],
  },
  paper: "#F4EEE3",
  ink: "#3E1A22",
  inkSoft: "#74545A",
  gold: ["#5A2E14", "#9A7038", "#D9B878"],
  ribbon: "#EADBD2",
  ribbonEdge: "#B98A86",
  seal: "gold",
  sealInk: "#6B3A1E",
  verse: "rum-21",
  swatches: [],
  heart: "#8C2F3B",
  gate: "velvet",
  real: {
    object: "/signature/real/velours",
    bg: "/signature/real/velours/bg.webp",
    paper: "/signature/real/velours/paper.webp",
    photo: "/signature/real/print-rings.webp",
  },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script", scaleFr: 0.95 },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [{ src: "pe-bouquet", w: 190, right: -70, top: -60, rot: 160 }],
    heroBottom: [],
    calendar: [],
    programme: [{ src: "pe-wine", w: 120, left: -52, top: -40, rot: -20 }],
    dress: [],
    closing: [{ src: "pe-bouquet", w: 210, left: -80, bottom: -30, rot: -15 }],
    print: [
      { src: "pe-bouquet", w: 200, right: -46, bottom: -26, rot: 8 },
      { src: "pe-blush", w: 96, left: 8, top: 22, rot: -30 },
    ],
  },
};

const musee: SignatureStyle = {
  emblem: "rose",
  calFrame: {
    kind: "cartouche",
    flora: [{ src: "pe-blush", w: 104, right: -44, bottom: -38, rot: 16 }],
  },
  paper: "#F5F1E8",
  ink: "#2E2A24",
  inkSoft: "#6A6256",
  gold: ["#5C4310", "#A47E2E", "#E2C57A"],
  ribbon: "#E9E1CF",
  ribbonEdge: "#B79A5E",
  seal: "gold",
  sealInk: "#5C4310",
  verse: "rum-21",
  swatches: [],
  heart: "#A47E2E",
  gate: "frame",
  real: {
    object: "/signature/real/musee",
    bg: "/signature/real/musee/bg.webp",
    paper: "/signature/real/musee/paper.webp",
    photo: "/signature/real/print-rings.webp",
  },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script", scaleFr: 0.95 },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [{ src: "pe-blush", w: 150, left: -60, bottom: -30, rot: -15 }],
    print: [{ src: "pe-bouquet", w: 180, right: -46, bottom: -26, rot: 8 }],
  },
};

export const REAL_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG25",
    slug: "velours",
    name: "Velours",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "velours",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "A burgundy velvet envelope sealed with gold wax on linen, blush and wine peonies; the couple's names are printed on the deckled card inside.",
    opening:
      "The camera moves in on the gold seal, it cracks in two, the envelope opens and the deckled card rises out of the velvet with the names on it.",
    fit: "Elegant weddings and engagements",
    sort: 25,
    hq: [0],
    palettes: [
      {
        name: "Velours bordeaux",
        light: "#F4EEE3",
        sky: "#EADBD2",
        mid: "#E8CF97",
        deep: "#6B3A1E",
        accent: "#8C2F3B",
        ink: "#3E1A22",
      },
    ],
    layout: "signature",
    signature: velours,
  },
  {
    code: "SG26",
    slug: "cadre-de-musee",
    name: "Cadre de musée",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "musee",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "A carved gilt frame on a pale gallery wall holds the couple's photo; a brass museum plaque underneath gives the date and the place.",
    opening:
      "The camera walks up to the frame, the photo dissolves into the printed card with the names, then steps back as the brass plaque appears.",
    fit: "Classic weddings and engagements",
    sort: 26,
    hq: [0],
    palettes: [
      {
        name: "Or ancien",
        light: "#F5F1E8",
        sky: "#E9E1CF",
        mid: "#E2C57A",
        deep: "#5C4310",
        accent: "#A47E2E",
        ink: "#2E2A24",
      },
    ],
    layout: "signature",
    signature: musee,
  },
];
