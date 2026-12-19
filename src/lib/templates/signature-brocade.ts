import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";

/**
 * SG38 Brocart d'or (Dec 19 2026). Mohamed shared webgencyinvitations.com and one of their reels ("I want a template
 * like that"): a velvet envelope whose flaps peel open in a gold light onto an arch over a lake with two swans. Babna's
 * own take, approved on Dec 19 with the burgundy option: the whole screen is an embroidered brocade envelope sealed with
 * the couple's wax; the seal cracks, the four flaps fold out in 3D while the camera moves in, a gold light blooms and
 * settles into a carved Andalusian arch over a misty lake, the names written in its sky. Ivory & gold first, sage &
 * gold, and Bordeaux as the one dark palette the client may choose. Every photo is Canva AI (Pro), cut by
 * design/signature/_generator/real/brocade_layers.py; flowers are camellia and freesia, used by no other template.
 */

const REAL_PAPER = "/signature/real/velours/paper.webp";

// on the shoulders of the arch, where the frame is empty: at the bottom corners they hid the last weeks (Dec 19)
const corners = (src: string, w = 100): FloraPiece[] => [
  { src, w, left: -66, top: -46, rot: 150, sway: 11 },
  { src, w: w - 8, right: -62, top: -42, rot: 210, sway: 12, flip: true },
];

const brocart: SignatureStyle = {
  vine: ["ph-camellia", "ph-freesia"],
  emblem: "rose",
  calFrame: { kind: "arch", flora: corners("ph-camellia") },
  // Dec 19 2026, Mohamed: "make the burgundy the main one"; ivory and sage stay as the client's other choices
  paper: "#4A1620",
  ink: "#F6E9DA",
  inkSoft: "#DCC3AE",
  gold: ["#B08A4A", "#DDBB78", "#F6E2AE"],
  ribbon: "#5C1E2A",
  ribbonEdge: "#8E4A55",
  seal: "gold",
  sealInk: "#6E4F22",
  tone: "dark",
  verse: "rum-21",
  swatches: ["#F3E6D0", "#D9B98A", "#E8C9C0", "#8C6A3C"],
  heart: "#C98A8A",
  petals: ["#F6E2E2", "#E8B9B9", "#FFFFFF"],
  gate: "brocade",
  brocade: "/signature/brocade/bordeaux",
  ambient: "glints",
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    {
      name: "Ivoire & or",
      colours: {
        paper: "#F8F2E7",
        ink: "#3B2F24",
        inkSoft: "#72634F",
        gold: ["#7A5A2B", "#B8914F", "#E9CD92"],
        ribbon: "#EFE3D0",
        ribbonEdge: "#CDB497",
        seal: "gold",
        sealInk: "#6E4F22",
        heart: "#D9B98A",
        petals: ["#FFFFFF", "#F6E8E2", "#F1DFC6"],
        tone: "light",
        brocade: "/signature/brocade/ivory",
      },
    },
    {
      name: "Sauge & or",
      colours: {
        paper: "#F4F5EE",
        ink: "#2F3A2F",
        inkSoft: "#66705F",
        gold: ["#6E5F32", "#AC9A62", "#E2D6A8"],
        ribbon: "#E8ECE0",
        ribbonEdge: "#C3CBB5",
        seal: "gold",
        sealInk: "#5B5228",
        heart: "#BFC9A8",
        petals: ["#FFFFFF", "#EEF1E6", "#F4F0DC"],
        tone: "light",
        brocade: "/signature/brocade/sage",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      // small and high: bigger, they reached the first words of the verse (Dec 19)
      { src: "ph-freesia", w: 116, right: -64, top: -58, rot: 196, sway: 10 },
      { src: "ph-camellia", w: 100, left: -58, top: -52, rot: 156, sway: 12 },
    ],
    // the scene above already carries the names: the families line at the bottom of this sheet stays clear
    heroBottom: [],
    calendar: [],
    programme: [{ src: "ph-camellia", w: 118, right: -66, top: 10, rot: -34, sway: 9, flip: true }],
    dress: [],
    closing: [
      { src: "ph-freesia", w: 190, left: -58, bottom: -38, rot: 14, sway: 10 },
      { src: "ph-camellia", w: 160, right: -58, bottom: -38, rot: -18, sway: 12, flip: true },
    ],
    print: [{ src: "ph-camellia", w: 116, right: -40, bottom: -40, rot: -20, sway: 10 }],
  },
};

export const BROCADE_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG38",
    slug: "brocart-dor",
    name: "Brocart d'or",
    theme: "mariage",
    launch: true,
    dark: true,
    scene: "brocart-dor",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Burgundy brocade embroidered in gold (or ivory, or sage), camellias and freesias, an arch over a misty lake with two swans.",
    opening:
      "The whole screen is an embroidered brocade envelope sealed with the couple's wax. The seal cracks, the four flaps fold out while the camera moves in, a gold light blooms and settles into an arch over a lake where two swans meet.",
    fit: "Weddings and engagements, romantic and luxurious",
    sort: 38,
    hq: [0],
    palettes: [
      { name: "Bordeaux & or", light: "#4A1620", sky: "#5C1E2A", mid: "#F6E2AE", deep: "#B08A4A", accent: "#DDBB78", ink: "#F6E9DA" },
    ],
    layout: "signature",
    signature: brocart,
  },
];
