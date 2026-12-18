import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";

/**
 * Six new templates after invitation-digitale.tn (Dec 18 2026). Mohamed: study their gallery, take inspiration
 * (never copy), use Canva, focus on animation and creativity inside the template, doors first. He approved this
 * list on Dec 18 before any building:
 *   SG32 Porte des roses: white French doors in a wall of roses open onto a candlelit aisle; petals fall all along.
 *   SG33 Moucharabieh: carved cedar lattice doors, the sun shining through; the lattice light drifts over the page.
 *   SG34 Portail du jardin: a white iron gate in jasmine and bougainvillea opens onto a candlelit path; fireflies.
 *   SG35 La porte aux ballons: a mint door with balloons tied to the knob; they float away as it opens (kids).
 *   SG36 Souffle les bougies: tap to blow out the candles of a cake, smoke curls up, the invitation appears.
 *   SG37 Bouteille à la mer: a bottle on the sand, the cork pops, the parchment unrolls with the invitation.
 * Every photo is Canva AI (Pro), cut by design/signature/_generator/real/door_layers.py and photo_objects.py into
 * public/signature/portal/<folder>. The doors use the portal gate with its light (the camera walks in from the first
 * frame, about eight seconds); the cake and the bottle have gates of their own (ObjectGates.tsx).
 */

const REAL_PAPER = "/signature/real/velours/paper.webp";

function corners(src: string, w = 130): FloraPiece[] {
  return [
    { src, w, left: -60, bottom: -66, rot: 26, sway: 11 },
    { src, w: w - 10, right: -56, bottom: -60, rot: -26, sway: 12, flip: true },
  ];
}

const IVORY_GOLD = {
  paper: "#F7F1E6",
  ink: "#3A3027",
  inkSoft: "#6E6155",
  gold: ["#7A5A2B", "#B8914F", "#E6C98C"] as [string, string, string],
  ribbon: "#EFE1D2",
  ribbonEdge: "#CDB39A",
  seal: "gold",
  sealInk: "#7E5A2A",
  heart: "#D8B98A",
};

/** SG32 Porte des roses: blush ivory and gold, peach garden roses and sweet peas. */
const roses: SignatureStyle = {
  vine: ["ph-rose-peach", "ph-sweetpea"],
  emblem: "rose",
  calFrame: { kind: "arch", flora: corners("ph-rose-peach", 120) },
  paper: "#FBF6F2",
  ink: "#3A2F2C",
  inkSoft: "#75655F",
  gold: ["#7A5A2B", "#B8914F", "#EBCF96"],
  ribbon: "#F5E6E0",
  ribbonEdge: "#DDBFB3",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "rum-21",
  swatches: [],
  heart: "#E2B3AC",
  petals: ["#F7E1DC", "#FFFFFF", "#EFC9C1", "#F3D6CF"],
  gate: "portal",
  portal: "/signature/portal/roses",
  doorBox: [18.85, 20.85, 62.31, 63.51],
  portalLight: true,
  portalExtra: "petals",
  ambient: "petals",
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    { name: "Ivoire & or", colours: IVORY_GOLD },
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
        petals: ["#FFFFFF", "#F4EBDD", "#EADBC2"],
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "ph-sweetpea", w: 190, right: -70, top: -40, rot: 200, sway: 10 },
      { src: "ph-rose-peach", w: 150, left: -60, top: -30, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "ph-rose-peach", w: 200, left: -80, bottom: -70, rot: 22, sway: 11 },
      { src: "ph-sweetpea", w: 180, right: -76, bottom: -66, rot: -24, sway: 10, flip: true },
    ],
    calendar: [],
    programme: [{ src: "ph-rose-peach", w: 120, right: -70, top: 10, rot: -36, sway: 9, flip: true }],
    dress: [],
    closing: [
      { src: "ph-sweetpea", w: 200, left: -60, bottom: -40, rot: 14, sway: 10 },
      { src: "ph-rose-peach", w: 170, right: -60, bottom: -40, rot: -18, sway: 12, flip: true },
    ],
    print: [{ src: "ph-rose-peach", w: 120, right: -40, bottom: -40, rot: -20, sway: 10 }],
  },
};

/** SG33 Moucharabieh: honey ivory, cedar and gold, coral ranunculus and lisianthus; the henna evening and the khotba. */
const mouch: SignatureStyle = {
  vine: ["ph-ranunculus", "ph-lisianthus"],
  emblem: "star8",
  calFrame: { kind: "arch", flora: corners("ph-ranunculus", 120) },
  paper: "#FAF3E8",
  ink: "#3B2A1E",
  inkSoft: "#7A6350",
  gold: ["#7A5326", "#B98A4E", "#E8C892"],
  ribbon: "#F3E4CC",
  ribbonEdge: "#D8BD94",
  seal: "gold",
  sealInk: "#7A5326",
  verse: "rum-21",
  swatches: ["#B5651D", "#E8C892", "#F3E4CC", "#7A2E2E"],
  heart: "#D9A86C",
  gate: "portal",
  portal: "/signature/portal/mouch",
  doorBox: [13.59, 3.2, 72.82, 70.73],
  portalLight: true,
  ambient: "lattice",
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    { name: "Ivoire & or", colours: IVORY_GOLD },
    {
      name: "Sauge & or",
      colours: {
        paper: "#F4F5EF",
        ink: "#2F3A30",
        inkSoft: "#66705F",
        gold: ["#6E5F32", "#AC9A62", "#E2D6A8"],
        ribbon: "#E8ECE0",
        ribbonEdge: "#C3CBB5",
        seal: "sage",
        sealInk: "#4E5B44",
        heart: "#BFC9A8",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "ph-ranunculus", w: 170, right: -60, top: -40, rot: 200, sway: 10 },
      { src: "ph-lisianthus", w: 140, left: -50, top: -30, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "ph-lisianthus", w: 170, left: -70, bottom: -70, rot: 22, sway: 11 },
      { src: "ph-ranunculus", w: 180, right: -76, bottom: -66, rot: -24, sway: 10, flip: true },
    ],
    calendar: [],
    programme: [{ src: "ph-ranunculus", w: 120, left: -70, top: 10, rot: 36, sway: 9 }],
    dress: [{ src: "ph-lisianthus", w: 110, right: -70, top: -30, rot: -40, sway: 10 }],
    closing: [
      { src: "ph-ranunculus", w: 190, left: -60, bottom: -40, rot: 14, sway: 10 },
      { src: "ph-lisianthus", w: 170, right: -60, bottom: -40, rot: -18, sway: 12, flip: true },
    ],
  },
};

/** SG34 Portail du jardin: sage ivory and pale gold, wisteria and cosmos; the khotba in a garden at dusk. */
const jardinPortail: SignatureStyle = {
  vine: ["ph-cosmos", "ph-wisteria"],
  emblem: "key",
  calFrame: { kind: "arch", flora: corners("ph-cosmos", 110) },
  paper: "#F6F6F0",
  ink: "#2F3A30",
  inkSoft: "#687266",
  gold: ["#7A6A3A", "#B4A26A", "#E6D9A8"],
  ribbon: "#EAEEE4",
  ribbonEdge: "#C5CDB9",
  seal: "sage",
  sealInk: "#4E5B44",
  verse: "rum-21",
  swatches: [],
  heart: "#C9B48A",
  gate: "portal",
  portal: "/signature/portal/jardin",
  doorBox: [12.56, 25.18, 74.87, 61.02],
  portalLight: true,
  portalExtra: "fireflies",
  ambient: "fireflies",
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Allura", scaleFr: 1.08 },
  variants: [
    { name: "Ivoire & or", colours: IVORY_GOLD },
    {
      name: "Bougainvillier",
      colours: {
        paper: "#FBF5F5",
        ink: "#3D2C33",
        inkSoft: "#7A6670",
        gold: ["#7E4E5C", "#B98493", "#EBC6CF"],
        ribbon: "#F5E4E8",
        ribbonEdge: "#DDB7C1",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#D9A0B0",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "ph-wisteria", w: 200, right: -80, top: -50, rot: 190, sway: 10 },
      { src: "ph-cosmos", w: 150, left: -60, top: -30, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "ph-cosmos", w: 180, left: -70, bottom: -70, rot: 22, sway: 11 },
      { src: "ph-cosmos", w: 170, right: -70, bottom: -60, rot: -24, sway: 10, flip: true },
    ],
    calendar: [],
    programme: [{ src: "ph-wisteria", w: 130, right: -80, top: 0, rot: -30, sway: 9, flip: true }],
    dress: [],
    closing: [
      { src: "ph-wisteria", w: 200, left: -70, bottom: -40, rot: 14, sway: 10 },
      { src: "ph-cosmos", w: 170, right: -60, bottom: -40, rot: -18, sway: 12, flip: true },
    ],
  },
};

const CONFETTI = ["#F6C9B4", "#CDE8DF", "#D9CBEF", "#FBE7B8", "#FFFFFF"];

/** SG35 La porte aux ballons: cream, mint, peach and lilac, pastel balloons; children's birthdays. */
const ballons: SignatureStyle = {
  emblem: "star8",
  calFrame: { kind: "round", flora: [{ src: "ph-balloons", w: 110, right: -46, top: -70, rot: 8, sway: 6 }] },
  paper: "#FBF8F3",
  ink: "#37354A",
  inkSoft: "#74708A",
  gold: ["#8A6A3A", "#C39B5C", "#EFD7A4"],
  ribbon: "#E5F2EC",
  ribbonEdge: "#BFD9CF",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "none",
  swatches: ["#F6C9B4", "#CDE8DF", "#D9CBEF", "#FBE7B8"],
  heart: "#F2B9A0",
  petals: CONFETTI,
  confetti: true,
  gate: "portal",
  portal: "/signature/portal/ballons",
  doorBox: [12.69, 13.74, 74.49, 70.97],
  portalLight: true,
  portalExtra: "balloons",
  ambient: "balloons",
  real: { paper: REAL_PAPER },
  fonts: { arDisplay: "Reem Kufi", frDisplay: "Great Vibes", scaleFr: 1.04 },
  variants: [
    {
      name: "Rose dragée",
      colours: {
        paper: "#FCF6F6",
        ink: "#3E2F3A",
        inkSoft: "#7D6876",
        gold: ["#8A5A63", "#C58E98", "#F2CDD3"],
        ribbon: "#F8E6EA",
        ribbonEdge: "#E3BCC5",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#F0A9B6",
        petals: ["#F8C8D2", "#FFFFFF", "#F6DDE2", "#FBE7B8"],
      },
    },
    {
      name: "Bleu layette",
      colours: {
        paper: "#F6F9FB",
        ink: "#2E3A4A",
        inkSoft: "#687687",
        gold: ["#5C6E86", "#93A8C2", "#D2E0EF"],
        ribbon: "#E6EFF6",
        ribbonEdge: "#BCCFE0",
        seal: "blue",
        sealInk: "#173A66",
        heart: "#A9C4E2",
        petals: ["#CFE2F3", "#FFFFFF", "#E2ECF6", "#FBE7B8"],
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "ph-balloons", w: 150, right: -50, top: -60, rot: 6, sway: 7 },
      { src: "ph-balloons", w: 120, left: -50, top: -30, rot: -10, sway: 8, flip: true },
    ],
    heroBottom: [],
    calendar: [],
    programme: [{ src: "ph-balloons", w: 100, left: -50, top: -20, rot: -8, sway: 7, flip: true }],
    dress: [],
    closing: [{ src: "ph-balloons", w: 150, right: -40, bottom: 20, rot: 6, sway: 7 }],
  },
};

/** SG36 Souffle les bougies: cream, blush and gold, gerberas and daisies; birthdays of every age. */
const bougies: SignatureStyle = {
  vine: ["ph-gerbera", "ph-daisy"],
  emblem: "heart",
  calFrame: { kind: "cartouche", flora: corners("ph-gerbera", 110) },
  paper: "#FBF6F0",
  ink: "#3B3330",
  inkSoft: "#75685F",
  gold: ["#7A5A2B", "#B8914F", "#EBCF96"],
  ribbon: "#F3E7DC",
  ribbonEdge: "#D7C0AA",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "none",
  swatches: ["#F3D9D4", "#EBCF96", "#F2E6D8", "#D5DEC8"],
  heart: "#E2A7A4",
  petals: ["#EBCF96", "#F3D9D4", "#FFFFFF", "#E2A7A4"],
  confetti: true,
  gate: "candles",
  portal: "/signature/portal/bougies",
  doorBox: [14, 6, 72, 74],
  flames: [
    [35.11, 11.94],
    [40.59, 12.18],
    [47.43, 9.94],
    [54.03, 11.92],
    [59.12, 12.22],
  ],
  ambient: "bokeh",
  real: { paper: REAL_PAPER },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Great Vibes", scaleFr: 1.02 },
  variants: [
    { name: "Ivoire & or", colours: { ...IVORY_GOLD, petals: ["#E6C98C", "#FFFFFF", "#EFE1D2"] } },
    {
      name: "Lilas",
      colours: {
        paper: "#F8F6FA",
        ink: "#352F40",
        inkSoft: "#726B7E",
        gold: ["#6E5A86", "#A592BE", "#DCD0EC"],
        ribbon: "#EEE9F4",
        ribbonEdge: "#CBC0DB",
        seal: "pearl",
        sealInk: "#5A4A72",
        heart: "#C2B0DA",
        petals: ["#DCD0EC", "#FFFFFF", "#EEE9F4", "#EBCF96"],
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "ph-gerbera", w: 170, right: -60, top: -40, rot: 200, sway: 10 },
      { src: "ph-daisy", w: 140, left: -50, top: -30, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "ph-gerbera", w: 180, left: -70, bottom: -70, rot: 22, sway: 11 },
      { src: "ph-gerbera", w: 170, right: -70, bottom: -60, rot: -24, sway: 10, flip: true },
    ],
    calendar: [],
    programme: [{ src: "ph-daisy", w: 120, left: -70, top: 10, rot: 36, sway: 9 }],
    dress: [],
    closing: [
      { src: "ph-gerbera", w: 190, left: -60, bottom: -40, rot: 14, sway: 10 },
      { src: "ph-gerbera", w: 170, right: -60, bottom: -40, rot: -18, sway: 12, flip: true },
    ],
  },
};

/** SG37 Bouteille à la mer: sand ivory and lagoon turquoise, shells and white coral; weddings and khotba by the sea. */
const bouteille: SignatureStyle = {
  emblem: "fish",
  calFrame: { kind: "round", flora: corners("ph-shells", 110) },
  paper: "#F8F6F0",
  ink: "#24363D",
  inkSoft: "#5E7178",
  gold: ["#2F6E73", "#5FA6A8", "#BFE3E0"],
  ribbon: "#E7F1EF",
  ribbonEdge: "#B9D6D2",
  seal: "pearl",
  sealInk: "#2F6E73",
  verse: "rum-21",
  swatches: [],
  heart: "#8FC9C6",
  gate: "bottle",
  portal: "/signature/portal/bouteille",
  doorBox: [0, 48, 100, 36],
  ambient: "glints",
  real: { paper: REAL_PAPER, photo: "/signature/real/print-rings.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Italianno", scaleFr: 1.12 },
  variants: [
    { name: "Sable & or", colours: IVORY_GOLD },
    {
      name: "Corail",
      colours: {
        paper: "#FCF6F2",
        ink: "#3D2F2B",
        inkSoft: "#7C6862",
        gold: ["#9A5A48", "#D08C76", "#F4CDBF"],
        ribbon: "#F8E7E0",
        ribbonEdge: "#E3C1B4",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#E8A894",
      },
    },
  ],
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [{ src: "ph-shells", w: 170, right: -50, top: -40, rot: 180, sway: 0 }],
    heroBottom: [{ src: "ph-shells", w: 190, left: -60, bottom: -60, rot: 0, sway: 0 }],
    calendar: [],
    programme: [{ src: "ph-shells", w: 110, right: -50, top: 0, rot: 200, sway: 0, flip: true }],
    dress: [],
    closing: [
      { src: "ph-shells", w: 180, left: -50, bottom: -30, rot: 0, sway: 0 },
      { src: "ph-shells", w: 160, right: -50, bottom: -30, rot: 0, sway: 0, flip: true },
    ],
  },
};

const wedding = (
  code: string,
  slug: string,
  name: string,
  sort: number,
  signature: SignatureStyle,
  palette: { name: string; light: string; sky: string; mid: string; deep: string; accent: string; ink: string },
  text: { idea: string; opening: string; fit: string; event?: string; theme?: TemplateDefinition["theme"] },
): TemplateDefinition => ({
  code,
  slug,
  name,
  theme: text.theme ?? "mariage",
  launch: true,
  dark: false,
  scene: slug,
  event: text.event ?? "wedding",
  fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
  eventTypes: text.theme === "fetes" ? ["birthday"] : ["wedding", "engagement"],
  idea: text.idea,
  opening: text.opening,
  fit: text.fit,
  sort,
  hq: [0],
  palettes: [palette],
  layout: "signature",
  signature,
});

export const DOOR_TEMPLATES: TemplateDefinition[] = [
  wedding(
    "SG32",
    "porte-des-roses",
    "Porte des roses",
    32,
    roses,
    { name: "Blush & or", light: "#FBF6F2", sky: "#F5E6E0", mid: "#EBCF96", deep: "#7A5A2B", accent: "#B8914F", ink: "#3A2F2C" },
    {
      idea: "Blush ivory and gold, white roses and peonies, petals that keep falling softly over the page.",
      opening:
        "A photograph: white French doors inside a wall of white and blush roses. The camera walks in as they open onto a candlelit aisle, a warm light pours through and petals drift toward the guest.",
      fit: "Weddings and the soirée, romantic and bright",
    },
  ),
  wedding(
    "SG33",
    "moucharabieh",
    "Moucharabieh",
    33,
    mouch,
    { name: "Miel & or", light: "#FAF3E8", sky: "#F3E4CC", mid: "#E8C892", deep: "#7A5326", accent: "#B98A4E", ink: "#3B2A1E" },
    {
      event: "henna",
      theme: "fiancailles",
      idea: "Honey ivory, cedar and gold, orange blossom and jasmine; the lattice light drifts slowly across the page.",
      opening:
        "A photograph: two carved cedar moucharabieh doors with the sun shining through them. They open onto a riad set for the henna evening, its fountain full of rose petals, as the camera walks in.",
      fit: "The henna evening, the khotba and the outiya",
    },
  ),
  wedding(
    "SG34",
    "portail-du-jardin",
    "Portail du jardin",
    34,
    jardinPortail,
    { name: "Sauge & or", light: "#F6F6F0", sky: "#EAEEE4", mid: "#E6D9A8", deep: "#7A6A3A", accent: "#B4A26A", ink: "#2F3A30" },
    {
      event: "khotba",
      theme: "fiancailles",
      idea: "Sage ivory and pale gold, jasmine and bougainvillea, fireflies blinking over the page.",
      opening:
        "A photograph: a white wrought-iron gate in a stone arch covered with jasmine and bougainvillea, fireflies around it. The gate swings open onto a path of candles under string lights.",
      fit: "Engagements and garden weddings at dusk",
    },
  ),
  wedding(
    "SG35",
    "porte-aux-ballons",
    "La porte aux ballons",
    35,
    ballons,
    { name: "Menthe & pêche", light: "#FBF8F3", sky: "#E5F2EC", mid: "#EFD7A4", deep: "#8A6A3A", accent: "#C39B5C", ink: "#37354A" },
    {
      event: "birthday",
      theme: "fetes",
      idea: "Cream, mint, peach and lilac, pastel balloons and confetti; balloons rise softly over the page.",
      opening:
        "A photograph: a mint arched door with a bunch of pastel balloons tied to its knob. The door opens, the balloons float away up the screen and confetti bursts onto a party room.",
      fit: "Children's birthdays, soft and joyful",
    },
  ),
  wedding(
    "SG36",
    "souffle-les-bougies",
    "Souffle les bougies",
    36,
    bougies,
    { name: "Crème & or", light: "#FBF6F0", sky: "#F3E7DC", mid: "#EBCF96", deep: "#7A5A2B", accent: "#B8914F", ink: "#3B3330" },
    {
      event: "birthday",
      theme: "fetes",
      idea: "Cream, blush and gold, garden roses, warm bokeh lights floating over the page.",
      opening:
        "A photograph: a two-tier cream cake with flowers and lit candles. The guest taps to blow them out: the flames go out, smoke curls up, golden confetti falls and the invitation appears.",
      fit: "Birthdays of every age",
    },
  ),
  wedding(
    "SG37",
    "bouteille-a-la-mer",
    "Bouteille à la mer",
    37,
    bouteille,
    { name: "Lagune & sable", light: "#F8F6F0", sky: "#E7F1EF", mid: "#BFE3E0", deep: "#2F6E73", accent: "#5FA6A8", ink: "#24363D" },
    {
      idea: "Sand ivory and lagoon turquoise, shells and white coral, sun glints on the page.",
      opening:
        "A photograph: a glass bottle on wet sand at the edge of a turquoise sea, the foam washing over it. The cork pops, the parchment rises out of the bottle and unrolls with the invitation.",
      fit: "Beach weddings and engagements by the sea",
    },
  ),
];
