import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";

/**
 * Film templates (Dec 12 2026). After the Far7a analysis Mohamed chose to add new templates from its best ideas,
 * without touching the existing ones. Each opens on a short film modelled in Blender (design/signature/_generator,
 * rendered by .github/workflows/render-films.yml into public/signature/<folder>), never an AI video, and the
 * page stays light, Babna's own design:
 *   SG22 L'écrin: a blush velvet ring box opens on a gold solitaire (engagements, khotba).
 *   SG23 Hammam de la mariée: a white marble hammam under a dome of star skylights, steam and rose petals.
 *   SG24 Chebbek: blue shutters open on the sea from a whitewashed room.
 */

function corners(src: string, w = 130, filter?: string): FloraPiece[] {
  return [
    { src, w, left: -60, bottom: -66, rot: 26, sway: 11, filter },
    { src, w: w - 10, right: -56, bottom: -60, rot: -26, sway: 12, flip: true, filter },
  ];
}

const JASMINE_SOFT = "saturate(.75) brightness(1.18) contrast(.9)";

/** SG22 L'écrin: blush paper and rose gold, white roses and peonies, a burst of tiny diamonds when it opens. */
const ecrin: SignatureStyle = {
  emblem: "rings",
  calFrame: { kind: "cartouche", flora: corners("peony-white", 120) },
  petals: ["#FFFFFF", "#F6E2AE", "#F2C9C0", "#E8EEF6"],
  burst: "gems",
  paper: "#FBF4F1",
  ink: "#3E2B2B",
  inkSoft: "#7A6262",
  gold: ["#7E4E43", "#B98474", "#EBC6B6"],
  ribbon: "#F6E4DE",
  ribbonEdge: "#DDB7AC",
  seal: "rosegold",
  sealInk: "#7A473E",
  verse: "rum-21",
  swatches: [],
  heart: "#D9A79C",
  gate: "film",
  filmHint: "box",
  palace: "/signature/ecrin",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    {
      name: "Ivoire & or",
      colours: {
        paper: "#F7F1E6",
        ink: "#3A3027",
        inkSoft: "#6E6155",
        gold: ["#7A5A2B", "#B8914F", "#E6C98C"],
        ribbon: "#EFE1D2",
        ribbonEdge: "#CDB39A",
        seal: "gold",
        sealInk: "#7E5A2A",
        heart: "#D8B98A",
      },
    },
    {
      name: "Champagne",
      colours: {
        paper: "#F8F3EA",
        ink: "#40362B",
        inkSoft: "#776A5B",
        gold: ["#85693F", "#C2A574", "#EEDDBA"],
        ribbon: "#F2E9DA",
        ribbonEdge: "#D6C3A2",
        seal: "pearl",
        sealInk: "#85693F",
        heart: "#D6BE96",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "peony-white", w: 190, right: -70, top: -40, rot: 200, sway: 10 },
      { src: "rose-alba", w: 150, left: -60, top: -30, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "rose-alba", w: 200, left: -80, bottom: -70, rot: 22, sway: 11 },
      { src: "peony-white", w: 180, right: -76, bottom: -66, rot: -24, sway: 10, flip: true },
    ],
    calendar: [],
    programme: [{ src: "rose-alba", w: 130, right: -60, top: 20, rot: -36, sway: 9, flip: true }],
    dress: [],
    closing: [
      { src: "peony-white", w: 200, left: -60, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-alba", w: 180, right: -60, bottom: -40, rot: -18, sway: 12, flip: true },
    ],
  },
};

/** SG23 Hammam de la mariée: white marble paper, warm copper ink, rose petals falling like steam drops. */
const hammam: SignatureStyle = {
  emblem: "star8",
  calFrame: { kind: "arch", flora: corners("rose-damascena", 110) },
  petals: ["#E58C9A", "#F3C2C8", "#FFFFFF", "#EBA3AE"],
  paper: "#F8F5F1",
  ink: "#3A2E2A",
  inkSoft: "#75665E",
  gold: ["#7A4A2E", "#BF875C", "#EED2B6"],
  ribbon: "#F3E9E1",
  ribbonEdge: "#D9BFA9",
  seal: "rosegold",
  sealInk: "#7A4A2E",
  verse: "rum-21",
  swatches: [],
  heart: "#E58C9A",
  gate: "film",
  filmHint: "enter",
  palace: "/signature/hammam",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Great Vibes", scaleFr: 1.02 },
  variants: [
    {
      name: "Marbre & or",
      colours: {
        paper: "#F6F4EF",
        ink: "#2E2A24",
        inkSoft: "#6B665C",
        gold: ["#6E5A35", "#A99064", "#E3D3AE"],
        ribbon: "#EFEBE2",
        ribbonEdge: "#CFC6B4",
        seal: "gold",
        sealInk: "#5E5440",
        heart: "#C9A05A",
      },
    },
    {
      name: "Eau de rose",
      colours: {
        paper: "#FBF1F0",
        ink: "#47302F",
        inkSoft: "#7A6260",
        gold: ["#7E4E43", "#B98474", "#EBC6B6"],
        ribbon: "#F6E1DE",
        ribbonEdge: "#DDB4AE",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#E3A0A8",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [{ src: "rose-damascena", w: 160, right: -64, top: -30, rot: 196, sway: 11 }],
    heroBottom: [
      { src: "rose-centifolia", w: 190, left: -76, bottom: -70, rot: 20, sway: 11 },
      { src: "jasmine", w: 140, right: -54, bottom: -40, rot: -26, sway: 12, flip: true, filter: JASMINE_SOFT },
    ],
    calendar: [],
    programme: [{ src: "rose-damascena", w: 120, left: -56, top: 20, rot: 36, sway: 9 }],
    dress: [],
    closing: [
      { src: "rose-centifolia", w: 190, right: -64, bottom: -40, rot: -16, sway: 12, flip: true },
      { src: "jasmine", w: 140, left: -50, bottom: -30, rot: 16, sway: 11, filter: JASMINE_SOFT },
    ],
  },
};

/** SG24 Chebbek: whitewashed paper, Sidi Bou blue ink, bougainvillea and jasmine at the edges. */
const chebbek: SignatureStyle = {
  emblem: "door",
  foil: ["#1F4F7A", "#5B8DB8", "#D3E5F4"],
  calFrame: {
    kind: "arch",
    flora: [
      { src: "sbs-bougain", w: 160, left: -60, top: -30, rot: 0 },
      { src: "jasmine", w: 110, right: -44, bottom: -34, rot: -24, flip: true, filter: JASMINE_SOFT },
    ],
  },
  petals: ["#D63C8C", "#E86FAA", "#FFFFFF", "#9CC6E6"],
  paper: "#F7F9FA",
  ink: "#1E3F66",
  inkSoft: "#566B84",
  gold: ["#1D4E89", "#3C7BC0", "#A9CBEA"],
  ribbon: "#EAF1F8",
  ribbonEdge: "#B9CDE3",
  seal: "blue",
  sealInk: "#173A66",
  verse: "rum-21",
  swatches: [],
  heart: "#D2508A",
  gate: "film",
  filmHint: "window",
  palace: "/signature/chebbek",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    {
      name: "Turquoise",
      colours: {
        paper: "#F4F9F8",
        ink: "#1F4A4E",
        inkSoft: "#557072",
        gold: ["#1F6B70", "#3E9BA0", "#B6DEDF"],
        ribbon: "#E6F2F1",
        ribbonEdge: "#B1D3D2",
        seal: "blue",
        sealInk: "#1F4A4E",
        heart: "#D2508A",
      },
    },
    {
      name: "Blanc & or",
      colours: {
        paper: "#FAF8F3",
        ink: "#2E2A24",
        inkSoft: "#6B665C",
        gold: ["#7A5A2B", "#B8914F", "#E6C98C"],
        ribbon: "#F2ECE0",
        ribbonEdge: "#D3C2A2",
        seal: "gold",
        sealInk: "#7E5A2A",
        heart: "#D2508A",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "sbs-bougain", w: 220, right: -80, top: -40, rot: 0, sway: 10 },
      { src: "jasmine", w: 130, left: -50, top: -20, rot: 160, sway: 12, filter: JASMINE_SOFT },
    ],
    heroBottom: [
      { src: "jasmine", w: 160, left: -60, bottom: -50, rot: 20, sway: 11, filter: JASMINE_SOFT },
      { src: "sbs-bougain", w: 180, right: -70, bottom: -40, rot: 180, sway: 12, flip: true },
    ],
    calendar: [],
    programme: [{ src: "sbs-bougain", w: 130, left: -60, top: 10, rot: 0, sway: 10 }],
    dress: [],
    closing: [
      { src: "sbs-bougain", w: 200, right: -70, bottom: -30, rot: 180, sway: 12, flip: true },
      { src: "jasmine", w: 150, left: -50, bottom: -30, rot: 14, sway: 11, filter: JASMINE_SOFT },
    ],
  },
};

export const FILM_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG22",
    slug: "ecrin",
    name: "L'écrin",
    theme: "fiancailles",
    launch: true,
    dark: false,
    scene: "ecrin",
    event: "khotba",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Blush paper and rose gold for the promise: white roses and peonies at the edges, a burst of tiny diamonds.",
    opening:
      "A short 3D film: a blush velvet ring box with a gold rim stands on ivory marble; the lid lifts and a gold solitaire rises out of its satin cushion as the camera comes close.",
    fit: "Engagements (khotba, fatha) and the ring, soft and luminous",
    sort: 22,
    hq: [0],
    palettes: [
      {
        name: "Blush & or rose",
        light: "#FBF4F1",
        sky: "#F6E4DE",
        mid: "#EBC6B6",
        deep: "#7E4E43",
        accent: "#B98474",
        ink: "#3E2B2B",
      },
    ],
    layout: "signature",
    signature: ecrin,
  },
  {
    code: "SG23",
    slug: "hammam-de-la-mariee",
    name: "Hammam de la mariée",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "hammam-de-la-mariee",
    event: "hammam",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding"],
    idea: "The bride's hammam: white marble paper, warm copper lettering, rose petals and jasmine.",
    opening:
      "A short 3D film: we walk into a white marble hammam under a dome pierced with star skylights; light falls through the steam onto a basin strewn with rose petals.",
    fit: "The bride's hammam and the small ceremonies of the wedding week",
    sort: 23,
    hq: [0],
    palettes: [
      {
        name: "Marbre & cuivre",
        light: "#F8F5F1",
        sky: "#F3E9E1",
        mid: "#EED2B6",
        deep: "#7A4A2E",
        accent: "#BF875C",
        ink: "#3A2E2A",
      },
    ],
    layout: "signature",
    signature: hammam,
  },
  {
    code: "SG24",
    slug: "chebbek",
    name: "Chebbek",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "chebbek",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The window on the sea (الشبّاك): whitewashed paper, Sidi Bou blue ink, bougainvillea and jasmine.",
    opening:
      "A short 3D film: in a whitewashed room the blue shutters of an arched window swing open on the morning sea, and the camera leans out over the sill.",
    fit: "Weddings and engagements by the sea, fresh and bright",
    sort: 24,
    hq: [0],
    palettes: [
      {
        name: "Bleu Sidi Bou",
        light: "#F7F9FA",
        sky: "#EAF1F8",
        mid: "#A9CBEA",
        deep: "#1D4E89",
        accent: "#3C7BC0",
        ink: "#1E3F66",
      },
    ],
    layout: "signature",
    signature: chebbek,
  },
];
