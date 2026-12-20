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
 * Dec 20 (Mohamed, after trying it on his iPhone): the garden pergola and the shutter window behind the countdown are
 * removed, and the three palettes became three templates: SG39 Rivage du matin, SG40 Rivage au couchant, SG41 Rivage
 * de nuit (each one palette, its own envelope).
 * Not SG28 Côte italienne, which is a photographed flat-lay: this one is paint, from the envelope to the icons.
 */

const REAL_PAPER = "/signature/real/velours/paper.webp";
const P = "/signature/painted";

// small, on the corners of the calendar frame, never over the grid (Dec 19 rule: flowers frame, never cover)
const corners = (src: string, w = 96): FloraPiece[] => [
  { src, w, left: -60, top: -44, rot: 150, sway: 11 },
  { src, w: w - 8, right: -58, top: -40, rot: 210, sway: 12, flip: true },
];

const matin: SignatureStyle = {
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
  painting: { icons: `${P}/icons` },
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "pt-oleander", w: 120, right: -64, top: -56, rot: 196, sway: 10 },
      { src: "pt-jasmine", w: 104, left: -58, top: -50, rot: 156, sway: 12 },
    ],
    // the painted frame above already carries the names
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

const couchant: SignatureStyle = {
  ...matin,
  paper: "#FBF4EE",
  ink: "#5A3B45",
  inkSoft: "#8A6A70",
  gold: ["#8A5E3A", "#C08F62", "#EED2AE"],
  ribbon: "#F6EDE4",
  ribbonEdge: "#D9BFAA",
  sealInk: "#7A4E2A",
  heart: "#F0A48C",
  petals: ["#FFFFFF", "#F9D9CF", "#F3D2DD"],
  painted: `${P}/soleil`,
  paintedInside: "#7A4A55",
};

const nuit: SignatureStyle = {
  ...matin,
  paper: "#1E2B29",
  ink: "#F1EAD8",
  inkSoft: "#C9C0AA",
  gold: ["#B08A4A", "#DDBB78", "#F6E2AE"],
  ribbon: "#2A3A37",
  ribbonEdge: "#5E6E62",
  sealInk: "#6E4F22",
  heart: "#DDBB78",
  petals: ["#FFFFFF", "#F2EBD6", "#E6EFE9"],
  tone: "dark",
  painted: `${P}/nuit`,
  paintedInside: "#14211F",
};

/** What the three Rivage templates share; each brings its code, name, colours and envelope. */
const rivageTemplate = (
  t: Pick<TemplateDefinition, "code" | "slug" | "name" | "dark" | "idea" | "sort" | "palettes" | "signature">,
): TemplateDefinition => ({
  ...t,
  theme: "mariage",
  launch: true,
  scene: t.slug,
  event: "wedding",
  fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
  eventTypes: ["wedding", "engagement"],
  opening: OPENING,
  fit: "Summer and seaside weddings, romantic and colourful",
  hq: [0],
  layout: "signature",
});

const OPENING =
  "The whole screen is a painted envelope tied with a satin bow and a sprig of jasmine. The bow loosens and the ribbon slides away, the flap folds up, a card with the names rises from the pocket and the camera moves into the painting, which frames the names.";

export const PAINTED_TEMPLATES: TemplateDefinition[] = [
  rivageTemplate({
    code: "SG39",
    slug: "rivage-peint",
    name: "Rivage du matin",
    dark: false,
    idea: "An envelope painted in oil in the morning light, a Mediterranean coast with white houses and blue shutters, jasmine and oleander, tied with a satin ribbon.",
    sort: 39,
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
    signature: matin,
  }),
  rivageTemplate({
    code: "SG40",
    slug: "rivage-au-couchant",
    name: "Rivage au couchant",
    dark: false,
    idea: "The painted coast envelope at sunset: rose and apricot sky over the white houses and the sea, oleander and jasmine, a satin ribbon.",
    sort: 40,
    palettes: [
      {
        name: "Coucher de soleil",
        light: "#FBF4EE",
        sky: "#F6EDE4",
        mid: "#EED2AE",
        deep: "#8A5E3A",
        accent: "#C08F62",
        ink: "#5A3B45",
      },
    ],
    signature: couchant,
  }),
  rivageTemplate({
    code: "SG41",
    slug: "rivage-de-nuit",
    name: "Rivage de nuit",
    dark: true,
    idea: "The painted coast envelope on a summer night: moon over the sea, lit windows, jasmine, a satin ribbon, ivory and gold on deep green.",
    sort: 41,
    palettes: [
      {
        name: "Nuit d'été",
        light: "#1E2B29",
        sky: "#2A3A37",
        mid: "#F6E2AE",
        deep: "#B08A4A",
        accent: "#DDBB78",
        ink: "#F1EAD8",
      },
    ],
    signature: nuit,
  }),
];
