import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";

/**
 * Film templates (Dec 12 2026). After the Far7a analysis Mohamed chose to add new templates from its best ideas,
 * without touching the existing ones. Each opens on a short film modelled in Blender (design/signature/_generator,
 * rendered by .github/workflows/render-films.yml into public/signature/<folder>), never an AI video, and the
 * page stays light, Babna's own design:
 *   SG22 L'écrin: a blush velvet ring box opens on two rings, hers and his (engagements, khotba).
 * Dec 14 2026: Mohamed removed SG23 Hammam de la mariée and SG24 Chebbek, and asked for two rings in L'écrin.
 */

function corners(src: string, w = 130, filter?: string): FloraPiece[] {
  return [
    { src, w, left: -60, bottom: -44, rot: 26, sway: 11, filter },
    { src, w: w - 10, right: -56, bottom: -40, rot: -26, sway: 12, flip: true, filter },
  ];
}

/** SG22 L'écrin: blush paper and rose gold, white roses and peonies, two rings in the box. */
const ecrin: SignatureStyle = {
  emblem: "rings",
  calFrame: { kind: "cartouche", flora: corners("peony-white", 120) },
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
  palace: "/signature/ecrin2",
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
    idea: "Blush paper and rose gold for the promise: white roses and peonies at the edges.",
    opening:
      "A photographic film (Canva photos): a blush velvet ring box with a gold rim on white marble under warm bokeh lights; a golden light glows from its seam, the box opens inside the light onto two rings, her diamond solitaire and his gold band, as the camera comes close.",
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
];
