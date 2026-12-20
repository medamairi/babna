import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";

/**
 * SG39 Rivage peint (Dec 20 2026). Mohamed shared an Instagram reel ("I need a template like it"): an Italian-coast
 * envelope painted in oil, tied with a satin bow, whose flap opens onto a painted frame around the names, then a
 * countdown in a blossom wreath, a garden, a dark green celebration card and a timeline of painted icons. Babna's own
 * take, approved on Dec 20 ("Go"): a generic Mediterranean coast (white houses, blue shutters, sailboats) with
 * jasmine and oleander, the countdown in a window with its blue shutters open on the sea, the message above a
 * lemon-garden pergola, the venue on an olive card with a gold filet, oil-painted icons on the programme.
 * Matin (light) first, Coucher de soleil (light, warm) and Nuit d'été (the one dark palette, the client's choice).
 * Every painting is Canva AI (Pro); the envelope is cut by design/signature/_generator/real/painted_layers.py.
 * Not SG28 Côte italienne, which is a photographed flat-lay: this one is paint, from the envelope to the icons.
 */

const REAL_PAPER = "/signature/real/velours/paper.webp";
const P = "/signature/painted";

// small, on the corners of the calendar frame, never over the grid (Dec 19 rule: flowers frame, never cover)
const corners = (src: string, w = 96): FloraPiece[] => [
  { src, w, left: -60, top: -44, rot: 150, sway: 11 },
  { src, w: w - 8, right: -58, top: -40, rot: 210, sway: 12, flip: true },
];

const rivage: SignatureStyle = {
  emblem: "blossom",
  calFrame: { kind: "cartouche", flora: corners("pt-jasmine") },
  paper: "#FAF7F0",
  ink: "#23465F",
  inkSoft: "#5E7486",
  gold: ["#8A6A2E", "#BF9A55", "#EBD49A"],
  ribbon: "#F3EEE3",
  ribbonEdge: "#CFC3A8",
  seal: "gold",
  sealInk: "#7A5A1C",
  verse: "rum-21",
  swatches: ["#F4F1EA", "#9CC3D8", "#F2C4CC", "#2E5E7E"],
  heart: "#E89AA6",
  petals: ["#FFFFFF", "#F7D6DC", "#FBEFEF"],
  gate: "painted",
  painted: `${P}/matin`,
  paintedInside: "#1F4763",
  painting: { window: `${P}/window.webp`, garden: `${P}/garden.webp`, icons: `${P}/icons` },
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    {
      name: "Coucher de soleil",
      colours: {
        paper: "#FBF4EE",
        ink: "#5A3B45",
        inkSoft: "#8A6A70",
        gold: ["#8A5E3A", "#C08F62", "#EED2AE"],
        ribbon: "#F6EDE4",
        ribbonEdge: "#D9BFAA",
        seal: "gold",
        sealInk: "#7A4E2A",
        heart: "#F0A48C",
        petals: ["#FFFFFF", "#F9D9CF", "#F3D2DD"],
        tone: "light",
        painted: `${P}/soleil`,
        paintedInside: "#7A4A55",
      },
    },
    {
      name: "Nuit d'été",
      colours: {
        paper: "#1E2B29",
        ink: "#F1EAD8",
        inkSoft: "#C9C0AA",
        gold: ["#B08A4A", "#DDBB78", "#F6E2AE"],
        ribbon: "#2A3A37",
        ribbonEdge: "#5E6E62",
        seal: "gold",
        sealInk: "#6E4F22",
        heart: "#DDBB78",
        petals: ["#FFFFFF", "#F2EBD6", "#E6EFE9"],
        tone: "dark",
        painted: `${P}/nuit`,
        paintedInside: "#14211F",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "pt-oleander", w: 120, right: -64, top: -56, rot: 196, sway: 10 },
      { src: "pt-jasmine", w: 104, left: -58, top: -50, rot: 156, sway: 12 },
    ],
    // the painted frame above already carries the names, and the garden painting closes this sheet
    heroBottom: [],
    calendar: [],
    programme: [{ src: "pt-oleander", w: 116, right: -66, top: 10, rot: -34, sway: 9, flip: true }],
    dress: [],
    closing: [
      { src: "pt-jasmine", w: 180, left: -56, bottom: -36, rot: 14, sway: 10 },
      { src: "pt-oleander", w: 170, right: -58, bottom: -38, rot: -18, sway: 12, flip: true },
    ],
    print: [{ src: "pt-jasmine", w: 112, right: -40, bottom: -40, rot: -20, sway: 10 }],
  },
};

export const PAINTED_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG39",
    slug: "rivage-peint",
    name: "Rivage peint",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "rivage-peint",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "An envelope painted in oil, a Mediterranean coast with white houses and blue shutters, jasmine and oleander, tied with a satin ribbon.",
    opening:
      "The whole screen is a painted envelope tied with a satin bow and a sprig of jasmine. The bow loosens and the ribbon slides away, the flap folds up, a card rises from the pocket and the camera moves into the painting, which frames the names.",
    fit: "Summer and seaside weddings, romantic and colourful",
    sort: 39,
    hq: [0],
    palettes: [
      {
        name: "Matin",
        light: "#FAF7F0",
        sky: "#F3EEE3",
        mid: "#EBD49A",
        deep: "#8A6A2E",
        accent: "#BF9A55",
        ink: "#23465F",
      },
    ],
    layout: "signature",
    signature: rivage,
  },
];
