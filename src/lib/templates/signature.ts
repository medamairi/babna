import type { FloraPiece, SignatureStyle, TemplateDefinition } from "./types";
import { FILM_TEMPLATES } from "./signature-films";

/** Two flower plates at the bottom corners of the calendar frame, the right one mirrored (as ChungDoi's Qasr). */
function corners(src: string, w = 130, filter?: string): FloraPiece[] {
  return [
    { src, w, left: -60, bottom: -66, rot: 26, sway: 11, filter },
    { src, w: w - 10, right: -56, bottom: -60, rot: -26, sway: 12, flip: true, filter },
  ];
}

/**
 * Signature collection (Dec 2026, Mohamed: "fewer templates, but top quality"). Hand-tuned, not generated.
 * Flowers are Pierre-Joseph and Henry Joseph Redouté watercolours (public domain / CC0 scans, credits in
 * public/signature/CREDITS.md), cut out by design/signature/_generator/cutout.py.
 */

const rosesBlanches: SignatureStyle = {
  emblem: "rose",
  calFrame: { kind: "cartouche", flora: corners("rose-indica", 120) },
  petals: ["#FFFDF8", "#F3EADB", "#EADFC9"],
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
  variants: [
    {
      name: "Blush & or rose",
      colours: {
        paper: "#F9EFEC",
        ink: "#4A3236",
        inkSoft: "#7D6467",
        gold: ["#7E4E43", "#B98474", "#EBC6B6"],
        ribbon: "#F4E1DC",
        ribbonEdge: "#D6B2A9",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#DDA2A0",
      },
    },
    {
      name: "Sauge & or pâle",
      colours: {
        paper: "#F3F4EC",
        ink: "#2E3B33",
        inkSoft: "#637067",
        gold: ["#6E5A35", "#A99064", "#E3D3AE"],
        ribbon: "#E4E9DC",
        ribbonEdge: "#B7C2AC",
        seal: "sage",
        sealInk: "#4C5A45",
        heart: "#AFBE9F",
      },
    },
  ],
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

const JASMINE_SOFT = "saturate(.75) brightness(1.18) contrast(.9)";

/** SG2: white magnolia, Madonna lily and white peony on champagne ivory, sealed envelope with a pearl seal. */
const magnolia: SignatureStyle = {
  emblem: "rings",
  foil: ["#6F6A62", "#C9C3B8", "#F6F3EC"],
  calFrame: { kind: "cartouche", flora: corners("magnolia", 100) },
  petals: ["#FFFFFF", "#F1ECE2", "#E4E9DC"],
  paper: "#F8F4EC",
  ink: "#2F3A33",
  inkSoft: "#66706A",
  gold: ["#6E5A35", "#A99064", "#E3D3AE"],
  ribbon: "#ECE6DA",
  ribbonEdge: "#C9BFA9",
  seal: "pearl",
  sealInk: "#7D6C4E",
  verse: "furqan-74",
  swatches: ["#F1ECE2", "#D8D2C0", "#B9C2B0", "#E6DCC9"],
  heart: "#B9C4AC",
  gate: "envelope",
  fonts: { arDisplay: "Amiri", frDisplay: "Great Vibes", scaleAr: 0.86, scaleFr: 1.02 },
  variants: [
    {
      name: "Bleu poudré",
      colours: {
        paper: "#F1F4F7",
        ink: "#24323F",
        inkSoft: "#5E6B78",
        gold: ["#4F6278", "#8DA0B6", "#D5DFEA"],
        ribbon: "#E3EAF1",
        ribbonEdge: "#B4C3D3",
        seal: "pearl",
        sealInk: "#4F6278",
        heart: "#A9BCD0",
      },
    },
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
  ],
  flora: {
    coverLeft: [
      { src: "peony-white", w: 210, left: -90, top: -70, rot: 160 },
      { src: "lily", w: 230, left: -80, bottom: 10, rot: 20 },
    ],
    coverRight: [
      { src: "magnolia", w: 240, right: -75, top: -40, rot: 14 },
      { src: "rose-leucantha", w: 190, right: -70, bottom: -40, rot: -18 },
    ],
    heroTop: [
      { src: "magnolia", w: 260, right: -120, top: -120, rot: 22, sway: 11 },
      { src: "lily", w: 240, left: 60, top: -120, rot: 170, sway: 10 },
      { src: "peony-white", w: 210, left: -110, top: -120, rot: 150, sway: 12 },
    ],
    heroBottom: [
      { src: "rose-leucantha", w: 210, left: -80, bottom: -90, rot: 30, sway: 11 },
      { src: "jasmine", w: 150, right: -60, bottom: -50, rot: -28, sway: 9, filter: JASMINE_SOFT },
    ],
    calendar: [{ src: "lily", w: 170, right: -80, top: -20, rot: -40, sway: 12 }],
    programme: [{ src: "jasmine", w: 130, left: -60, top: 20, rot: 40, sway: 9, filter: JASMINE_SOFT }],
    dress: [{ src: "rose-leucantha", w: 130, right: -80, top: -40, rot: -36, sway: 10 }],
    closing: [
      { src: "peony-white", w: 200, left: -60, bottom: -50, rot: 16, sway: 12 },
      { src: "magnolia", w: 230, right: -100, bottom: -30, rot: 8, sway: 10 },
    ],
  },
};

/** SG3: Tunisian orange blossom (zhar), olive and jasmine on warm ivory, gatefold card with a gold seal. */
const fleurDoranger: SignatureStyle = {
  emblem: "blossom",
  calFrame: { kind: "cartouche", flora: corners("orange-blossom", 120) },
  petals: ["#FFFFFF", "#FBF3E2", "#F3E3C4"],
  paper: "#FAF5EA",
  ink: "#33392C",
  inkSoft: "#6B6E5E",
  gold: ["#7A5A2B", "#B8914F", "#EBCF96"],
  ribbon: "#E9EADC",
  ribbonEdge: "#BFC3A6",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "dhariyat-49",
  swatches: ["#F3E9D6", "#EBCFAE", "#C8D0B5", "#F0DCB8"],
  heart: "#E2B884",
  gate: "curtain",
  fonts: { arDisplay: "Gulzar", frDisplay: "Parisienne", arWeight: 400, tallAr: true, scaleAr: 0.84, scaleFr: 0.92 },
  variants: [
    {
      name: "Pêche douce",
      colours: {
        paper: "#FBF1EA",
        ink: "#4A362C",
        inkSoft: "#7E675B",
        gold: ["#8A5A3C", "#C48E6A", "#F0CDB5"],
        ribbon: "#F6E2D6",
        ribbonEdge: "#D9B49E",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#E3A98E",
      },
    },
    {
      name: "Vert d'eau",
      colours: {
        paper: "#F0F5F2",
        ink: "#26413A",
        inkSoft: "#5D7770",
        gold: ["#3F6B5E", "#7FA89A", "#C9DED5"],
        ribbon: "#E2EEE9",
        ribbonEdge: "#AFCBBF",
        seal: "sage",
        sealInk: "#3F5A4E",
        heart: "#9FC2B3",
      },
    },
  ],
  flora: {
    coverLeft: [
      { src: "orange-blossom", w: 210, left: -80, top: -70, rot: 165 },
      { src: "olive", w: 160, left: -40, bottom: -40, rot: 24 },
    ],
    coverRight: [
      { src: "orange-blossom", w: 220, right: -90, bottom: -60, rot: -14 },
      { src: "jasmine", w: 150, right: -50, top: -60, rot: 200, filter: JASMINE_SOFT },
    ],
    heroTop: [
      { src: "orange-blossom", w: 240, right: -100, top: -150, rot: 205, sway: 11 },
      { src: "olive", w: 190, left: 80, top: -150, rot: 175, sway: 9 },
      { src: "jasmine", w: 190, left: -100, top: -130, rot: 150, sway: 12, filter: JASMINE_SOFT },
    ],
    heroBottom: [
      { src: "olive", w: 190, left: -60, bottom: -90, rot: 26, sway: 11 },
      { src: "orange-blossom", w: 170, right: -70, bottom: -70, rot: -30, sway: 9 },
    ],
    calendar: [{ src: "orange-blossom", w: 140, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "olive", w: 120, left: -55, top: 20, rot: 36, sway: 9 }],
    dress: [{ src: "jasmine", w: 120, right: -80, top: -40, rot: -40, sway: 10, filter: JASMINE_SOFT }],
    closing: [
      { src: "orange-blossom", w: 220, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "olive", w: 170, right: -40, bottom: -50, rot: -20, sway: 12 },
    ],
  },
};

const BLUSH = "saturate(.62) brightness(1.1)";

/** SG4: tree peonies and Redouté's pink roses on blush paper, sealed envelope with a rose-gold seal. */
const pivoine: SignatureStyle = {
  emblem: "heart",
  foil: ["#8E5A55", "#C98F86", "#F3D3CB"],
  calFrame: { kind: "cartouche", flora: corners("rose-centifolia", 120, BLUSH) },
  petals: ["#F6D9DA", "#FBE9E8", "#EFC6C8"],
  paper: "#FAF2EE",
  ink: "#4A3237",
  inkSoft: "#7D6468",
  gold: ["#7E4E43", "#B98474", "#EBC6B6"],
  ribbon: "#F3DFD9",
  ribbonEdge: "#D4AFA6",
  seal: "rosegold",
  sealInk: "#7A473E",
  verse: "naba-8",
  swatches: ["#F2D9D2", "#E3BAB4", "#DCCBC0", "#C9D1C0"],
  heart: "#DDA2A0",
  gate: "veil",
  fonts: { arDisplay: "Mirza", frDisplay: "Allura", scaleAr: 0.9, scaleFr: 1.08 },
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
        heart: "#DDA2A0",
      },
    },
    {
      name: "Rose poudré & argent",
      colours: {
        paper: "#F8F1F1",
        ink: "#3F3438",
        inkSoft: "#776A6E",
        gold: ["#6F6A70", "#A9A3AA", "#DEDAE0"],
        ribbon: "#F0E4E6",
        ribbonEdge: "#CDBDC1",
        seal: "pearl",
        sealInk: "#6F6A70",
        heart: "#D9AFB6",
      },
    },
  ],
  flora: {
    coverLeft: [
      { src: "peony-tree", w: 230, left: -90, top: -60, rot: 160, filter: BLUSH },
      { src: "rose-carolina", w: 190, left: -60, bottom: -50, rot: 20, filter: BLUSH },
    ],
    coverRight: [
      { src: "rose-agatha", w: 200, right: -80, top: -50, rot: 200, filter: BLUSH },
      { src: "peony-rose", w: 220, right: -90, bottom: -60, rot: -14, filter: BLUSH },
    ],
    heroTop: [
      { src: "peony-tree", w: 250, right: -110, top: -150, rot: 210, sway: 11, filter: BLUSH },
      { src: "rose-monsoniana", w: 210, left: 70, top: -150, rot: 176, sway: 10, filter: BLUSH },
      { src: "rose-agatha", w: 210, left: -100, top: -130, rot: 150, sway: 12, filter: BLUSH },
    ],
    heroBottom: [
      { src: "peony-rose", w: 220, left: -80, bottom: -90, rot: 28, sway: 11, filter: BLUSH },
      { src: "rose-pomponiana", w: 150, right: -60, bottom: -60, rot: -30, sway: 9, filter: BLUSH },
    ],
    calendar: [{ src: "rose-centifolia", w: 140, right: -60, top: -10, rot: -30, sway: 12, filter: BLUSH }],
    programme: [{ src: "rose-pomponiana", w: 120, left: -60, top: 20, rot: 40, sway: 9, filter: BLUSH }],
    dress: [{ src: "rose-carolina", w: 120, right: -80, top: -40, rot: -40, sway: 10, filter: BLUSH }],
    closing: [
      { src: "peony-tree", w: 230, left: -50, bottom: -40, rot: 12, sway: 10, filter: BLUSH },
      { src: "rose-monsoniana", w: 190, right: -50, bottom: -50, rot: -18, sway: 12, filter: BLUSH },
    ],
  },
};

/** SG5: jasmine (mechmoum), olive branches and white roses on cool ivory, gatefold card with a sage seal. */
const jasmin: SignatureStyle = {
  emblem: "blossom",
  calFrame: { kind: "cartouche", flora: corners("jasmine", 120, JASMINE_SOFT) },
  petals: ["#FFFFFF", "#F4F6EE", "#E3EAD6"],
  paper: "#F6F4EC",
  ink: "#2E3B33",
  inkSoft: "#637067",
  gold: ["#6E5A35", "#A99064", "#E3D3AE"],
  ribbon: "#E4E9DC",
  ribbonEdge: "#B7C2AC",
  seal: "sage",
  sealInk: "#4C5A45",
  verse: "rum-21",
  swatches: ["#F4F2EA", "#DDE3D2", "#C9C3AE", "#EDE4D3"],
  heart: "#AFBE9F",
  gate: "door",
  doorArt: "/signature/door/jasmin1",
  fonts: { arDisplay: "Reem Kufi", frDisplay: "Italianno", arWeight: 600, scaleAr: 0.8, scaleFr: 1.28 },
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
      name: "Bleu ciel",
      colours: {
        paper: "#F1F5F8",
        ink: "#23364A",
        inkSoft: "#5C6E80",
        gold: ["#3E5C7A", "#7E9DBB", "#CFDDEA"],
        ribbon: "#E2EBF3",
        ribbonEdge: "#B2C6D9",
        seal: "pearl",
        sealInk: "#3E5C7A",
        heart: "#9DB7CF",
      },
    },
  ],
  flora: {
    coverLeft: [
      { src: "jasmine", w: 180, left: -95, top: -95, rot: 160, filter: JASMINE_SOFT },
      { src: "rose-muscosa", w: 170, left: -50, bottom: -40, rot: 20 },
    ],
    coverRight: [
      { src: "olive", w: 170, right: -80, top: -90, rot: 200 },
      { src: "jasmine", w: 220, right: -80, bottom: -60, rot: -14, filter: JASMINE_SOFT },
    ],
    heroTop: [
      { src: "jasmine", w: 240, right: -100, top: -150, rot: 205, sway: 11, filter: JASMINE_SOFT },
      { src: "olive", w: 190, left: 80, top: -150, rot: 178, sway: 9 },
      { src: "rose-leucantha", w: 200, left: -100, top: -130, rot: 150, sway: 12 },
    ],
    heroBottom: [
      { src: "rose-muscosa", w: 190, left: -70, bottom: -90, rot: 28, sway: 11 },
      { src: "olive", w: 150, right: -60, bottom: -60, rot: -30, sway: 9 },
    ],
    calendar: [{ src: "jasmine", w: 140, right: -60, top: -10, rot: -30, sway: 12, filter: JASMINE_SOFT }],
    programme: [{ src: "olive", w: 120, left: -55, top: 20, rot: 36, sway: 9 }],
    dress: [{ src: "rose-leucantha", w: 120, right: -80, top: -40, rot: -40, sway: 10 }],
    closing: [
      { src: "jasmine", w: 220, left: -50, bottom: -40, rot: 14, sway: 10, filter: JASMINE_SOFT },
      { src: "rose-muscosa", w: 170, right: -40, bottom: -50, rot: -18, sway: 12 },
    ],
  },
};

const GARDEN = "saturate(.85) brightness(1.04)";

/** SG6 birthday: Redouté garden roses in many colours, gold confetti, sealed envelope. */
const jardin: SignatureStyle = {
  calFrame: { kind: "cartouche", flora: corners("rose-monsoniana", 120, GARDEN) },
  paper: "#FAF6EF",
  ink: "#3B3330",
  inkSoft: "#75685F",
  gold: ["#7A5A2B", "#B8914F", "#EBCF96"],
  ribbon: "#F1E6DA",
  ribbonEdge: "#D3BCA4",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "none",
  swatches: ["#F3D9D4", "#EBCF96", "#D5DEC8", "#F2E6D8"],
  heart: "#E2A7A4",
  gate: "envelope",
  confetti: true,
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Great Vibes", scaleFr: 1.02 },
  flora: {
    coverLeft: [
      { src: "rose-provence", w: 190, left: -80, top: -60, rot: 160, filter: GARDEN },
      { src: "rose-carolina", w: 190, left: -70, bottom: -40, rot: 20, filter: GARDEN },
    ],
    coverRight: [
      { src: "rose-stelligera", w: 180, right: -70, top: -50, rot: 200, filter: GARDEN },
      { src: "rose-agatha", w: 200, right: -80, bottom: -50, rot: -14, filter: GARDEN },
    ],
    heroTop: [
      { src: "rose-pompon", w: 220, right: -100, top: -140, rot: 205, sway: 11, filter: GARDEN },
      { src: "rose-carolina", w: 200, left: 70, top: -150, rot: 176, sway: 10, filter: GARDEN },
      { src: "rose-provence", w: 200, left: -100, top: -130, rot: 150, sway: 12, filter: GARDEN },
    ],
    heroBottom: [
      { src: "rose-agatha", w: 200, left: -80, bottom: -90, rot: 28, sway: 11, filter: GARDEN },
      { src: "rose-stelligera", w: 160, right: -60, bottom: -60, rot: -30, sway: 9, filter: GARDEN },
    ],
    calendar: [{ src: "rose-monsoniana", w: 140, right: -60, top: -10, rot: -30, sway: 12, filter: GARDEN }],
    programme: [{ src: "rose-pompon", w: 120, left: -60, top: 20, rot: 40, sway: 9, filter: GARDEN }],
    dress: [{ src: "rose-carolina", w: 120, right: -80, top: -40, rot: -40, sway: 10, filter: GARDEN }],
    closing: [
      { src: "rose-provence", w: 210, left: -50, bottom: -40, rot: 12, sway: 10, filter: GARDEN },
      { src: "rose-agatha", w: 190, right: -50, bottom: -50, rot: -18, sway: 12, filter: GARDEN },
    ],
  },
};

/** SG7 birthday: bitter oranges in fruit and flower, olive and jasmine, gold confetti, gatefold card. */
const agrumes: SignatureStyle = {
  calFrame: { kind: "cartouche", flora: corners("orange-blossom", 120) },
  paper: "#FBF7EC",
  ink: "#353B2C",
  inkSoft: "#6B6E5E",
  gold: ["#7A5A2B", "#B8914F", "#EBCF96"],
  ribbon: "#F4E7CF",
  ribbonEdge: "#D9BE8E",
  seal: "sage",
  sealInk: "#4C5A45",
  verse: "none",
  swatches: ["#F5E3C4", "#EFC98F", "#CDD5BA", "#F7EEDC"],
  heart: "#EDB878",
  confetti: true,
  gate: "door",
  fonts: { arDisplay: "Mirza", frDisplay: "Parisienne", scaleAr: 0.95, scaleFr: 0.95 },
  flora: {
    coverLeft: [
      { src: "orange-blossom", w: 200, left: -80, top: -70, rot: 160 },
      { src: "jasmine", w: 160, left: -50, bottom: -40, rot: 24, filter: JASMINE_SOFT },
    ],
    coverRight: [
      { src: "olive", w: 160, right: -60, top: -80, rot: 200 },
      { src: "orange-blossom", w: 220, right: -90, bottom: -60, rot: -14 },
    ],
    heroTop: [
      { src: "orange-blossom", w: 230, right: -100, top: -150, rot: 200, sway: 11 },
      { src: "orange-blossom", w: 200, left: -90, top: -140, rot: 160, sway: 12 },
    ],
    heroBottom: [
      { src: "olive", w: 180, left: -60, bottom: -90, rot: 26, sway: 11 },
      { src: "jasmine", w: 150, right: -60, bottom: -60, rot: -30, sway: 9, filter: JASMINE_SOFT },
    ],
    calendar: [{ src: "orange-blossom", w: 140, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "olive", w: 120, left: -55, top: 20, rot: 36, sway: 9 }],
    dress: [{ src: "jasmine", w: 120, right: -80, top: -40, rot: -40, sway: 10, filter: JASMINE_SOFT }],
    closing: [
      { src: "orange-blossom", w: 210, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "olive", w: 170, right: -40, bottom: -50, rot: -20, sway: 12 },
    ],
  },
};

/**
 * SG8 Horizon (Dec 7 2026, Mohamed: conferences must look professional, darker, without wedding scripts or
 * flowers): midnight navy, a fine gold grid, Instrument Serif and Outfit, Alexandria in Arabic. Guests open
 * an access badge hanging on a gold lanyard.
 */
const horizon: SignatureStyle = {
  calFrame: { kind: "deco" },
  tone: "dark",
  paper: "#0F1C2E",
  ink: "#EEF1F5",
  inkSoft: "#A9B5C6",
  gold: ["#9A7B42", "#D3B26C", "#F1DEA9"],
  ribbon: "#E9E4D8",
  ribbonEdge: "#C2B08A",
  seal: "gold",
  sealInk: "#6E5124",
  verse: "none",
  swatches: [],
  heart: "#D3B26C",
  gate: "badge",
  fonts: {
    arDisplay: "Alexandria",
    frDisplay: "Instrument Serif",
    arText: "Readex Pro",
    frText: "Outfit",
    arWeight: 600,
    scaleAr: 0.82,
    scaleFr: 0.92,
    upper: true,
  },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [],
  },
};

/** SG9 Gala: charcoal and gold, art-deco corners and sliding deco doors, Bodoni Moda and Reem Kufi, no flowers. */
const gala: SignatureStyle = {
  calFrame: { kind: "deco" },
  tone: "dark",
  paper: "#17181C",
  ink: "#F2EEE6",
  inkSoft: "#B9B3A8",
  gold: ["#8E6B32", "#CFA960", "#F2DDA4"],
  ribbon: "#EDE5D5",
  ribbonEdge: "#CDB88E",
  seal: "gold",
  sealInk: "#6E5124",
  verse: "none",
  swatches: [],
  heart: "#CFA960",
  deco: true,
  gate: "slide",
  doorArt: "/signature/door/gala1",
  fonts: {
    arDisplay: "Reem Kufi",
    frDisplay: "Bodoni Moda",
    arText: "Readex Pro",
    frText: "Outfit",
    arWeight: 500,
    scaleAr: 0.85,
    scaleFr: 0.8,
    upper: true,
  },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [],
  },
};

/**
 * Dec 7 2026, Mohamed picked ChungDoi's green and red designs. SG10 Émeraude: deep emerald paper, gold foil,
 * white Redouté roses and a magnolia cut out solid for dark paper (flora "-d"), ivory satin ribbon, gold seal.
 */
const emeraude: SignatureStyle = {
  emblem: "star8",
  calFrame: { kind: "cartouche", flora: corners("rose-leucantha-d", 120) },
  petals: ["#FFFFFF", "#F3EFE4", "#E6D6A8"],
  tone: "dark",
  paper: "#103A2E",
  ink: "#F4ECDD",
  inkSoft: "#C9D2C6",
  gold: ["#9C7838", "#D9B56E", "#F6E3AE"],
  ribbon: "#EFE5D3",
  ribbonEdge: "#C8B48E",
  seal: "gold",
  sealInk: "#6E5124",
  verse: "rum-21",
  swatches: [],
  heart: "#D9B56E",
  gate: "bloom",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  variants: [
    {
      name: "Charbon & or",
      colours: {
        paper: "#1F2321",
        ink: "#F4ECDD",
        inkSoft: "#CFC9BD",
        gold: ["#9C7838", "#D9B56E", "#F6E3AE"],
        ribbon: "#EFE5D3",
        ribbonEdge: "#C8B48E",
        seal: "gold",
        sealInk: "#6E5124",
        heart: "#D9B56E",
      },
    },
    {
      name: "Olive & or",
      colours: {
        paper: "#2C3524",
        ink: "#F2EEE4",
        inkSoft: "#CFD0C2",
        gold: ["#9C7838", "#D9B56E", "#F6E3AE"],
        ribbon: "#EFE5D3",
        ribbonEdge: "#C8B48E",
        seal: "gold",
        sealInk: "#6E5124",
        heart: "#D9B56E",
      },
    },
  ],
  flora: {
    coverLeft: [
      { src: "rose-alba-d", w: 210, left: -95, top: -60, rot: 152 },
      { src: "magnolia-d", w: 190, left: -70, bottom: -50, rot: 22 },
    ],
    coverRight: [
      { src: "rose-muscosa-d", w: 200, right: -80, bottom: -50, rot: -16 },
      { src: "rose-leucantha-d", w: 150, right: -60, top: -50, rot: 206 },
    ],
    heroTop: [
      { src: "magnolia-d", w: 230, right: -95, top: -130, rot: 214, sway: 11 },
      { src: "rose-alba-d", w: 230, left: -100, top: -150, rot: 150, sway: 12 },
      { src: "rose-leucantha-d", w: 150, left: 110, top: -135, rot: 182, sway: 9 },
    ],
    heroBottom: [
      { src: "rose-muscosa-d", w: 190, left: -80, bottom: -80, rot: 26, sway: 11 },
      { src: "rose-alba-d", w: 170, right: -80, bottom: -70, rot: -28, sway: 9 },
    ],
    calendar: [{ src: "rose-leucantha-d", w: 140, right: -65, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "rose-muscosa-d", w: 130, left: -70, top: 20, rot: 38, sway: 9 }],
    dress: [],
    closing: [
      { src: "magnolia-d", w: 210, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-alba-d", w: 190, right: -60, bottom: -50, rot: -18, sway: 12 },
    ],
  },
};

/** SG11 Bordeaux: deep burgundy paper, white roses and lilies, gold foil, envelope with an ivory liner. */
const bordeaux: SignatureStyle = {
  emblem: "crown",
  calFrame: { kind: "cartouche", flora: corners("rose-muscosa-d", 120) },
  petals: ["#F4E8E2", "#E9CFC8", "#D9B47A"],
  tone: "dark",
  paper: "#4B1420",
  ink: "#F6ECE2",
  inkSoft: "#DCC6C2",
  gold: ["#A07A3A", "#DDB872", "#F8E6B4"],
  ribbon: "#F1E6D6",
  ribbonEdge: "#CDB794",
  seal: "gold",
  sealInk: "#6E5124",
  verse: "furqan-74",
  swatches: [],
  heart: "#DDB872",
  gate: "envelope",
  fonts: { arDisplay: "Amiri", frDisplay: "Great Vibes", scaleAr: 0.86 },
  flora: {
    coverLeft: [
      { src: "lily-d", w: 200, left: -80, top: -40, rot: 160 },
      { src: "rose-alba-d", w: 180, left: -70, bottom: -50, rot: 24 },
    ],
    coverRight: [
      { src: "rose-malmaison-d", w: 190, right: -70, bottom: -40, rot: -18 },
      { src: "rose-muscosa-d", w: 150, right: -55, top: -45, rot: 204 },
    ],
    heroTop: [
      { src: "rose-alba-d", w: 230, right: -100, top: -145, rot: 210, sway: 11 },
      { src: "lily-d", w: 210, left: -90, top: -120, rot: 160, sway: 12 },
      { src: "rose-muscosa-d", w: 140, left: 120, top: -125, rot: 178, sway: 9 },
    ],
    heroBottom: [
      { src: "rose-malmaison-d", w: 190, right: -80, bottom: -80, rot: -26, sway: 11 },
      { src: "rose-leucantha-d", w: 160, left: -70, bottom: -60, rot: 28, sway: 9 },
    ],
    calendar: [{ src: "rose-muscosa-d", w: 130, left: -60, top: -10, rot: 30, sway: 12 }],
    programme: [{ src: "lily-d", w: 150, right: -70, top: 20, rot: -38, sway: 9 }],
    dress: [],
    closing: [
      { src: "rose-alba-d", w: 210, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "lily-d", w: 190, right: -60, bottom: -40, rot: -20, sway: 12 },
    ],
  },
};

/** SG12 Rose rouge: ivory paper, Redouté crimson roses, names inside a gold arch, envelope with a crimson seal. */
const roseRouge: SignatureStyle = {
  emblem: "rose",
  foil: ["#7E1F2A", "#C0505C", "#F2B8BD"],
  calFrame: { kind: "cartouche", flora: corners("rose-pompon", 120) },
  petals: ["#C2333F", "#E06470", "#F4D6D3"],
  paper: "#F8F2E8",
  ink: "#3B2326",
  inkSoft: "#75585A",
  gold: ["#8A6430", "#C29A55", "#EBCF92"],
  ribbon: "#F2E4D8",
  ribbonEdge: "#D3B79E",
  seal: "red",
  sealInk: "#4A0A12",
  verse: "rum-21",
  swatches: [],
  heart: "#A3283A",
  gate: "envelope",
  arch: true,
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Allura", scaleFr: 1.05 },
  flora: {
    coverLeft: [
      { src: "rose-provence", w: 210, left: -85, top: -50, rot: 154 },
      { src: "rose-pompon", w: 170, left: -70, bottom: -40, rot: 22 },
    ],
    coverRight: [
      { src: "rose-provence", w: 210, right: -80, bottom: -50, rot: -14 },
      { src: "rose-pompon", w: 140, right: -55, top: -40, rot: 206 },
    ],
    heroTop: [
      { src: "rose-provence", w: 240, right: -105, top: -140, rot: 212, sway: 11 },
      { src: "rose-pompon", w: 200, left: -90, top: -130, rot: 152, sway: 12 },
    ],
    heroBottom: [
      { src: "rose-pompon", w: 170, left: -70, bottom: -70, rot: 26, sway: 11 },
      { src: "rose-provence", w: 190, right: -80, bottom: -80, rot: -26, sway: 9 },
    ],
    calendar: [{ src: "rose-pompon", w: 130, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "rose-provence", w: 130, left: -60, top: 20, rot: 38, sway: 9 }],
    dress: [],
    closing: [
      { src: "rose-provence", w: 210, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-pompon", w: 180, right: -60, bottom: -40, rot: -18, sway: 12 },
    ],
  },
};

/**
 * SG13 Palais (Dec 7 2026, after Invetini's first model): ivory palace doors with gilt laurel carving under a
 * garland of white flowers, tied with a satin bow. The door opens and the camera walks into the palace, in one film
 * rendered in Blender (design/signature/_generator/palais_film.py). v4 (Dec 8, Mohamed's Invetini screenshot): the
 * palace is a bright ivory hall modelled in Blender (palais_hall.py): grand staircase, gilt balustrades, tall
 * windows, crystal chandeliers and a polished marble floor, cool ivory rather than dark gold. The v3 patio film
 * lives on as SG17 Dar.
 */
const palais: SignatureStyle = {
  calFrame: {
    kind: "round",
    flora: [
      { src: "pal-column", w: 50, left: -40, bottom: -6, rot: 0 },
      { src: "pal-column", w: 50, right: -40, bottom: -6, rot: 0 },
      { src: "rose-alba", w: 100, left: -66, bottom: -50, rot: 24, sway: 11 },
      { src: "rose-alba", w: 92, right: -62, bottom: -46, rot: -24, sway: 12, flip: true },
    ],
  },
  paper: "#F6F4EF",
  ink: "#2B2A26",
  inkSoft: "#6B675E",
  gold: ["#6E6146", "#B19E77", "#E3D8BE"],
  ribbon: "#F2EFE8",
  ribbonEdge: "#CFC6B4",
  seal: "gold",
  sealInk: "#5E5440",
  verse: "rum-21",
  swatches: [],
  gate: "palace",
  palace: "/signature/palais",
  // the door without its ribbon (Mohamed, Dec 9: "remove the tape from the door")
  bareDoor: true,
  // Dec 9, Mohamed: "add other colour palettes, gold and doré"
  variants: [
    {
      name: "Or",
      colours: {
        paper: "#FAF7F0",
        ink: "#3A2E1C",
        inkSoft: "#7A6A50",
        gold: ["#5E410F", "#A97B2C", "#DDBE82"],
        ribbon: "#F6EEDC",
        ribbonEdge: "#D9C28E",
        seal: "gold",
        sealInk: "#5E4718",
        heart: "#C9A05A",
      },
    },
    {
      name: "Doré",
      colours: {
        paper: "#F6EDD8",
        ink: "#2E2414",
        inkSoft: "#75654A",
        gold: ["#A3740E", "#E3BC48", "#FFF0B2"],
        ribbon: "#FAF1D9",
        ribbonEdge: "#E3C77E",
        seal: "gold",
        sealInk: "#6A4F14",
        heart: "#D8B04A",
      },
    },
  ],
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  flora: {
    coverLeft: [],
    coverRight: [],
    // Ivory Corinthian columns cropped by the screen edge (Mohamed's reference, Dec 9): palais_column.py.
    heroTop: [
      { src: "pal-column", w: 112, left: -46, top: 40, rot: 0, sway: 0 },
      { src: "pal-column", w: 112, right: -46, top: 40, rot: 0, sway: 0 },
    ],
    heroBottom: [
      { src: "rose-alba", w: 200, left: -80, bottom: -80, rot: 26, sway: 11 },
      { src: "magnolia", w: 180, right: -80, bottom: -70, rot: -26, sway: 9 },
    ],
    calendar: [{ src: "rose-muscosa", w: 130, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "rose-alba", w: 130, left: -60, top: 20, rot: 38, sway: 9 }],
    dress: [],
    closing: [
      { src: "pal-column", w: 96, left: -42, bottom: 60, rot: 0, sway: 0 },
      { src: "pal-column", w: 96, right: -42, bottom: 60, rot: 0, sway: 0 },
      { src: "magnolia", w: 200, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-alba", w: 190, right: -60, bottom: -40, rot: -18, sway: 12 },
    ],
  },
};

/**
 * SG17 Dar (Dec 8 2026): the v3 Palais film kept as its own template when Palais moved to a bright ivory hall.
 * The carved door opens onto the patio of Dar Ben Abdallah in the Tunis medina (white marble, blue balconies,
 * CC BY-SA), champagne gilding, cool daylight, blue-grey ink. Film: design/signature/_generator/dar_film.py.
 */
const dar: SignatureStyle = {
  emblem: "key",
  calFrame: { kind: "arch", flora: corners("rose-muscosa", 120) },
  paper: "#F3F5F4",
  ink: "#21323B",
  inkSoft: "#5B6A72",
  gold: ["#5F5A4A", "#A0977F", "#DCD6C6"],
  ribbon: "#EEF1F0",
  ribbonEdge: "#C2C9C8",
  seal: "gold",
  sealInk: "#5A5547",
  verse: "rum-21",
  swatches: [],
  gate: "palace",
  palace: "/signature/dar",
  // Dec 9, Mohamed: arched door without the ribbon; the patio stays as the page background
  bareDoor: true,
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [
      { src: "rose-alba", w: 200, left: -80, bottom: -80, rot: 26, sway: 11 },
      { src: "magnolia", w: 180, right: -80, bottom: -70, rot: -26, sway: 9 },
    ],
    calendar: [{ src: "rose-muscosa", w: 130, right: -60, top: -10, rot: -30, sway: 12 }],
    programme: [{ src: "rose-alba", w: 130, left: -60, top: 20, rot: 38, sway: 9 }],
    dress: [],
    closing: [
      { src: "magnolia", w: 200, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-alba", w: 190, right: -60, bottom: -40, rot: -18, sway: 12 },
    ],
  },
};

/**
 * SG14 Sidi Bou Saïd (Dec 8 2026, Mohamed: "on the edges, something that explains the theme"): after ChungDoi's
 * themed models, the edges are watercolour pieces of the village itself, painted with
 * design/signature/_generator/watercolour.py from free-licence photographs (see public/signature/CREDITS.md):
 * bougainvillea over a white wall, a blue moucharabieh, a studded blue door, a window grille, the Café des Délices
 * panorama between sections and a white street faded behind the names. Jasmine (mechmoum) from Redouté.
 */
const sidiBouSaid: SignatureStyle = {
  emblem: "cage",
  foil: ["#1F4F7A", "#5B8DB8", "#D3E5F4"],
  calFrame: {
    kind: "arch",
    flora: [
      { src: "sbs-bougain", w: 170, left: -60, top: -30, rot: 0 },
      { src: "jasmine", w: 110, right: -44, bottom: -34, rot: -24, flip: true, filter: JASMINE_SOFT },
    ],
  },
  petals: ["#D63C8C", "#E86FAA", "#B8337A", "#FFFFFF"],
  paper: "#F7F8F6",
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
  gate: "portal",
  portal: "/signature/portal/sbs5",
  portalLight: true,
  scene: "sbs-scene",
  strip: "sbs-strip",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script", scaleAr: 0.92, scaleFr: 1.0 },
  flora: {
    coverLeft: [
      { src: "sbs-bougain", w: 320, left: -70, top: -30, rot: 0 },
      { src: "jasmine", w: 170, left: -70, bottom: -50, rot: 24, filter: JASMINE_SOFT },
    ],
    coverRight: [
      { src: "sbs-balcony", w: 210, right: -90, top: 70, rot: 0 },
      { src: "sbs-door", w: 170, right: -70, bottom: -30, rot: 0 },
    ],
    heroTop: [{ src: "jasmine", w: 170, right: -70, top: -90, rot: 200, sway: 11, filter: JASMINE_SOFT }],
    heroBottom: [{ src: "jasmine", w: 150, left: -60, bottom: -50, rot: 24, sway: 10, filter: JASMINE_SOFT }],
    calendar: [{ src: "sbs-door", w: 150, right: -75, top: 30, rot: 0 }],
    programme: [{ src: "sbs-balcony", w: 190, left: -95, top: 0, rot: 0 }],
    dress: [{ src: "sbs-grille", w: 130, right: -70, top: -20, rot: 0 }],
    closing: [
      { src: "sbs-doorflowers", w: 220, left: -95, bottom: -20, rot: 0 },
      { src: "sbs-bougain", w: 240, right: -110, bottom: -40, rot: 0 },
    ],
  },
};

/** SG15 Djerba (Dec 8 2026): the island at the edges, in watercolour (fishing boat, flamingos of Guellala, palm, a white door under bougainvillea, the lagoon); no opening, the invitation shows at once. */
const djerba: SignatureStyle = {
  emblem: "fish",
  foil: ["#1E6B66", "#4FA39C", "#CFEDE8"],
  calFrame: {
    kind: "arch",
    flora: [
      { src: "dje-palm", w: 100, left: -74, bottom: -24, rot: 0 },
      { src: "dje-flamingos", w: 130, right: -56, bottom: -30, rot: 0 },
    ],
  },
  petals: ["#F2A7B8", "#F7C6D0", "#FFFFFF"],
  paper: "#F6F9F9",
  ink: "#1D4F5C",
  inkSoft: "#557582",
  gold: ["#17657A", "#4FA3B5", "#BFE3EA"],
  ribbon: "#E8F3F4",
  ribbonEdge: "#B4D6DC",
  seal: "blue",
  sealInk: "#173A66",
  verse: "rum-21",
  swatches: [],
  heart: "#EE9AAE",
  gate: "none",
  scene: "dje-scene",
  strip: "dje-strip",
  stripSoft: true,
  fonts: { arDisplay: "Reem Kufi", frDisplay: "Italianno", arWeight: 600, scaleAr: 0.8, scaleFr: 1.28 },
  flora: {
    coverLeft: [
      { src: "dje-palm", w: 230, left: -70, top: -40, rot: 0 },
      { src: "dje-boat", w: 230, left: -80, bottom: 10, rot: 0 },
    ],
    coverRight: [{ src: "dje-flamingos", w: 260, right: -90, top: 120, rot: 0 }],
    heroTop: [],
    heroBottom: [{ src: "dje-flamingos", w: 220, right: -80, bottom: -40, rot: 0, sway: 12 }],
    calendar: [{ src: "dje-door", w: 170, right: -80, top: 20, rot: 0 }],
    programme: [{ src: "dje-boat", w: 200, left: -95, top: 0, rot: 0 }],
    dress: [{ src: "dje-palm", w: 150, right: -60, top: -40, rot: 0 }],
    closing: [
      { src: "dje-palm", w: 200, left: -70, bottom: -10, rot: 0 },
      { src: "dje-door", w: 200, right: -90, bottom: -20, rot: 0 },
    ],
  },
};

/** SG16 Sahara (Dec 8 2026): light and airy: a faint watercolour oasis behind the verse, a few small, soft pieces at the edges (palm, dates, a caravan); no opening. */
const sahara: SignatureStyle = {
  emblem: "moon",
  foil: ["#7A3E1E", "#B8683A", "#EDB48A"],
  calFrame: {
    kind: "arch",
    flora: [
      { src: "sah-grove-l", w: 96, left: -78, bottom: -34, rot: 0 },
      { src: "sah-grove-r", w: 88, right: -70, bottom: -34, rot: 0, flip: true },
    ],
  },
  petals: ["#B8338A", "#D660A8", "#FFFFFF"],
  paper: "#F8F7F3",
  ink: "#2F4A44",
  inkSoft: "#66776F",
  gold: ["#2F5A4E", "#5E8C7C", "#A9C4B8"],
  ribbon: "#EEF1EA",
  ribbonEdge: "#C4CFC2",
  seal: "sage",
  sealInk: "#4C5A45",
  verse: "rum-21",
  swatches: [],
  heart: "#C95A9E",
  gate: "none",
  scene: "sah-scene",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script", scaleAr: 0.92, scaleFr: 1.0 },
  // Oasis groves on the edges, cropped by the screen (Mohamed's ChungDoi Qasr reference, Dec 9): date palms, a white
  // domed kiosk, agaves and flowering shrubs, modelled in Blender (sahara_grove.py) and painted by figure_wc.py.
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [{ src: "sah-grove-r", w: 160, right: -56, top: 20, rot: 0 }],
    heroBottom: [{ src: "sah-grove-l", w: 190, left: -74, bottom: -150, rot: 0 }],
    calendar: [{ src: "sah-grove-r", w: 150, right: -62, top: 10, rot: 0 }],
    programme: [{ src: "sah-grove-r", w: 160, left: -60, top: 0, rot: 0, flip: true }],
    dress: [],
    closing: [
      { src: "sah-grove-r", w: 170, left: -60, bottom: -10, rot: 0, flip: true },
      { src: "sah-grove-l", w: 190, right: -70, bottom: -10, rot: 0, flip: true },
    ],
  },
};

/*
 * Dec 10 2026, after the Far7a study: three templates built on the objects of a Tunisian wedding, drawn by us
 * (SVG/CSS openings in src/components/invitation/signature/RitualGates.tsx), light ivory and gold.
 */

/** SG18 Fil d'or: a gold line draws an arched medina door nail by nail; gold line art and harqus, few flowers. */
const filDor: SignatureStyle = {
  emblem: "door",
  calFrame: { kind: "arch", flora: corners("jasmine", 100, JASMINE_SOFT) },
  petals: ["#FFFFFF", "#F6EEDC", "#EAD9B4"],
  paper: "#FAF6EE",
  ink: "#2E2924",
  inkSoft: "#6C625A",
  gold: ["#7A5A2B", "#B8914F", "#E6C98C"],
  ribbon: "#EFE6D6",
  ribbonEdge: "#CDB79A",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "rum-21",
  swatches: [],
  heart: "#E2C48E",
  gate: "trace",
  doorArt: "/signature/door/fil1",
  arch: true,
  ornament: "harqus",
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Parisienne", scaleFr: 0.95 },
  variants: [
    {
      name: "Sauge & or",
      colours: {
        paper: "#F4F5EE",
        ink: "#2E3B33",
        inkSoft: "#637067",
        gold: ["#6E5A35", "#A99064", "#E3D3AE"],
        ribbon: "#E4E9DC",
        ribbonEdge: "#B7C2AC",
        seal: "sage",
        sealInk: "#4C5A45",
        heart: "#BFC9AE",
      },
    },
    {
      name: "Blanc & argent",
      colours: {
        paper: "#F7F7F5",
        ink: "#2B2F33",
        inkSoft: "#666C72",
        gold: ["#5E6670", "#9AA3AD", "#DDE2E7"],
        ribbon: "#ECEEF0",
        ribbonEdge: "#BFC5CC",
        seal: "pearl",
        sealInk: "#5E6670",
        heart: "#C9D0D7",
      },
    },
  ],
  flora: {
    coverLeft: [{ src: "jasmine", w: 160, left: -70, top: -70, rot: 160, filter: JASMINE_SOFT }],
    coverRight: [{ src: "olive", w: 150, right: -70, bottom: -50, rot: -16 }],
    heroTop: [
      { src: "jasmine", w: 190, right: -90, top: -120, rot: 205, sway: 11, filter: JASMINE_SOFT },
      { src: "olive", w: 160, left: -80, top: -120, rot: 160, sway: 9 },
    ],
    heroBottom: [{ src: "jasmine", w: 150, left: -60, bottom: -70, rot: 26, sway: 11, filter: JASMINE_SOFT }],
    calendar: [],
    programme: [{ src: "olive", w: 110, left: -55, top: 20, rot: 36, sway: 9 }],
    dress: [],
    closing: [
      { src: "olive", w: 160, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "jasmine", w: 170, right: -60, bottom: -50, rot: -18, sway: 12, filter: JASMINE_SOFT },
    ],
  },
};

/**
 * SG19 Sendouk: the bride's walnut chest with gold bands, set with diamonds and rare stones, modelled in Blender;
 * a short film opens the (empty) lid. Brown walnut paper, ivory ink, gold foil, gem sprays instead of flowers.
 * Mohamed, Dec 10: "make it brown, even the theme", "diamonds and other rare jewellery", "the sendouk empty".
 * The opening bursts into cut gems instead of petals.
 */
const sendouk: SignatureStyle = {
  emblem: "gem",
  calFrame: { kind: "cartouche", flora: corners("gems-scatter", 84) },
  // Far7a-style themed confetti: cut diamonds and rare stones instead of petals.
  petals: ["#FFFFFF", "#DCEBFF", "#C2183B", "#1F4FB8", "#138A5B", "#F3C64C"],
  burst: "gems",
  tone: "dark",
  paper: "#3B2A20",
  ink: "#F5EBDD",
  inkSoft: "#D2C0AA",
  gold: ["#9C7638", "#D8B46E", "#F6E2AE"],
  ribbon: "#EFE2CF",
  ribbonEdge: "#C9AE88",
  seal: "gold",
  sealInk: "#6A4B22",
  verse: "rum-21",
  swatches: [],
  heart: "#D8B46E",
  gate: "sendouk",
  palace: "/signature/sendouk",
  hallSoft: true,
  fonts: { arDisplay: "Gulzar", frDisplay: "Great Vibes", arWeight: 400, tallAr: true, scaleAr: 0.84, scaleFr: 1.02 },
  variants: [
    {
      name: "Chocolat",
      colours: {
        paper: "#2E2019",
        ink: "#F3E8DA",
        inkSoft: "#CDBBA6",
        gold: ["#9A7438", "#D6B06A", "#F4DFA8"],
        ribbon: "#EBDDC9",
        ribbonEdge: "#C4A883",
        seal: "gold",
        sealInk: "#5E4220",
        heart: "#D6B06A",
      },
    },
    {
      name: "Cannelle",
      colours: {
        paper: "#5A3A26",
        ink: "#FAF0E2",
        inkSoft: "#E0CCB4",
        gold: ["#A27C3E", "#E0BE7A", "#F8E8BC"],
        ribbon: "#F2E6D4",
        ribbonEdge: "#CFB48E",
        seal: "gold",
        sealInk: "#6E4F25",
        heart: "#E0BE7A",
      },
    },
  ],
  // Mohamed, Dec 10: "replace the flowers by diamonds and other rare diamonds": jewelled sprays rendered in Blender
  // (design/signature/_generator/gem_flora.py) instead of the painted roses.
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [
      { src: "gems-spray", w: 250, right: -60, top: -10, rot: 196, sway: 12 },
      { src: "gems-scatter", w: 170, left: -50, top: 10, rot: 160, sway: 14 },
    ],
    heroBottom: [
      { src: "gems-spray", w: 230, left: -60, bottom: -30, rot: 10, sway: 12 },
      { src: "gems-scatter", w: 150, right: -50, bottom: -20, rot: -20, sway: 14 },
    ],
    calendar: [],
    programme: [{ src: "gems-scatter", w: 130, left: -60, top: 20, rot: 40, sway: 12 }],
    dress: [],
    closing: [
      { src: "gems-spray", w: 240, right: -70, bottom: -20, rot: -12, flip: true, sway: 12 },
      { src: "gems-scatter", w: 160, left: -50, bottom: -10, rot: 12, sway: 14 },
    ],
  },
};

/**
 * SG20 Nuit du henné: harqus bands in gold, orange blossom and jasmine on rosy ivory; opens directly, with no
 * opening (Mohamed, Dec 10: he did not like the henna tray opening, "remove it completely").
 */
const henne: SignatureStyle = {
  emblem: "star8",
  foil: ["#8E5A55", "#C98F86", "#F3D3CB"],
  calFrame: { kind: "harqus", flora: corners("orange-blossom", 100) },
  petals: ["#FFFFFF", "#F6DCD6", "#E8B9AE"],
  paper: "#FBF5EE",
  ink: "#3B2E2A",
  inkSoft: "#76655D",
  gold: ["#7A5A2B", "#B8914F", "#E6C98C"],
  ribbon: "#F2E2D7",
  ribbonEdge: "#D6B3A1",
  seal: "rosegold",
  sealInk: "#7A473E",
  verse: "rum-21",
  swatches: [],
  heart: "#D99A92",
  gate: "none",
  ornament: "harqus",
  fonts: { arDisplay: "Mirza", frDisplay: "Allura", arWeight: 600, scaleAr: 0.92, scaleFr: 1.1 },
  variants: [
    {
      name: "Pistache & or",
      colours: {
        paper: "#F5F6EE",
        ink: "#33392C",
        inkSoft: "#6B6E5E",
        gold: ["#6E5A35", "#A99064", "#E3D3AE"],
        ribbon: "#E7ECD9",
        ribbonEdge: "#BCC6A4",
        seal: "sage",
        sealInk: "#4C5A45",
        heart: "#D7A59A",
      },
    },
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
        heart: "#D8A497",
      },
    },
  ],
  flora: {
    coverLeft: [{ src: "orange-blossom", w: 170, left: -80, top: -70, rot: 165 }],
    coverRight: [{ src: "jasmine", w: 160, right: -70, bottom: -40, rot: -14, filter: JASMINE_SOFT }],
    heroTop: [
      { src: "orange-blossom", w: 220, right: -100, top: -150, rot: 205, sway: 11 },
      { src: "rose-provence", w: 180, left: -90, top: -130, rot: 150, sway: 12 },
      { src: "jasmine", w: 150, left: 100, top: -150, rot: 178, sway: 9, filter: JASMINE_SOFT },
    ],
    heroBottom: [
      { src: "olive", w: 170, left: -60, bottom: -90, rot: 26, sway: 11 },
      { src: "orange-blossom", w: 160, right: -70, bottom: -70, rot: -30, sway: 9 },
    ],
    calendar: [],
    programme: [{ src: "orange-blossom", w: 120, left: -55, top: 20, rot: 36, sway: 9 }],
    dress: [{ src: "jasmine", w: 120, right: -80, top: -40, rot: -40, sway: 10, filter: JASMINE_SOFT }],
    closing: [
      { src: "orange-blossom", w: 210, left: -50, bottom: -40, rot: 14, sway: 10 },
      { src: "rose-provence", w: 170, right: -50, bottom: -50, rot: -20, sway: 12 },
    ],
  },
};

/**
 * SG21 Hikayetna (حكايتنا, "our story"): an old leather-bound book tooled in gold rests between candles; the cover
 * opens, three leaves turn and we fall into the first page. The invitation is that page: aged parchment, foxed and
 * darker at the edges, candles burning at the edges, no flowers. Mohamed, Dec 10: "a book opening, the book of
 * our stories, then an old paper of book with candles on the edges". Light and warm.
 */
const hikayetna: SignatureStyle = {
  emblem: "book",
  foil: ["#5E4220", "#9A7442", "#D9BD86"],
  calFrame: { kind: "cartouche" },
  // Golden dust drifting in the lantern light once the book opens (no flowers, Mohamed Dec 10).
  petals: ["#E6C98C", "#F6E2AE", "#C9A45C"],
  burst: "dust",
  paper: "#F5EAD2",
  ink: "#2F2015",
  inkSoft: "#5E4A36",
  // darker gold so the names read on the tan parchment (Dec 12)
  gold: ["#5C3F18", "#8A642A", "#C9A55E"],
  ribbon: "#8E3A33",
  ribbonEdge: "#6B2621",
  seal: "gold",
  sealInk: "#7E5A2A",
  verse: "rum-21",
  swatches: [],
  heart: "#B07A52",
  gate: "book",
  // Dec 12, Mohamed's video: an ivory book with gilt corners and a painted sprig, on a linen cloth, opens on the
  // table; a Blender film (book_film.py) played like the palace one. The page itself is the parchment, no hall.
  palace: "/signature/book",
  noHallHero: true,
  aged: true,
  // old candles on brass sticks at the page edges, in place of the lanterns (Mohamed, Dec 12)
  candles: true,
  fonts: { arDisplay: "Amiri", frDisplay: "Pinyon Script", scaleAr: 0.9 },
  variants: [
    {
      name: "Rose ancien",
      colours: {
        paper: "#F1E2D6",
        ink: "#47302F",
        inkSoft: "#7A6260",
        gold: ["#7E4E43", "#B98474", "#EBC6B6"],
        ribbon: "#9B4A4C",
        ribbonEdge: "#7A3537",
        seal: "rosegold",
        sealInk: "#7A473E",
        heart: "#B98474",
      },
    },
    {
      name: "Sauge ancienne",
      colours: {
        paper: "#ECE7CE",
        ink: "#34392B",
        inkSoft: "#66695A",
        gold: ["#6E5A35", "#A99064", "#E3D3AE"],
        ribbon: "#5E6B4A",
        ribbonEdge: "#465236",
        seal: "sage",
        sealInk: "#4C5A45",
        heart: "#A99064",
      },
    },
  ],
  // Mohamed, Dec 10: no flowers anywhere on the book of our story
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [],
  },
};

const BASE_TEMPLATES: TemplateDefinition[] = [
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
  {
    code: "SG2",
    slug: "magnolia",
    name: "Magnolia",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "magnolia",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Champagne ivory, white magnolia, Madonna lily and white peony, Amiri calligraphy and Great Vibes script.",
    opening:
      "An ivory envelope with a gold-lined pointed flap and a pearl wax seal: the flap lifts and the envelope slides away.",
    fit: "Weddings and engagements with a calm, luminous look",
    sort: 1,
    hq: [0],
    palettes: [
      {
        name: "Champagne",
        light: "#F8F4EC",
        sky: "#ECE6DA",
        mid: "#E3D3AE",
        deep: "#8C7A55",
        accent: "#A99064",
        ink: "#2F3A33",
      },
    ],
    layout: "signature",
    signature: magnolia,
  },
  {
    code: "SG3",
    slug: "fleur-doranger",
    name: "Fleur d'oranger",
    theme: "fiancailles",
    launch: true,
    dark: false,
    scene: "fleur-doranger",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Tunisian orange blossom, olive and jasmine on warm ivory, Gulzar calligraphy and Parisienne script.",
    opening: "Satin curtains with a gold-fringed valance: the seal breaks and the drapes part slowly to the sides.",
    fit: "Weddings, kteb and engagements with a Tunisian spring feel",
    sort: 2,
    hq: [0],
    palettes: [
      {
        name: "Zhar",
        light: "#FAF5EA",
        sky: "#E9EADC",
        mid: "#EBCF96",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#33392C",
      },
    ],
    layout: "signature",
    signature: fleurDoranger,
  },
  {
    code: "SG4",
    slug: "pivoine",
    name: "Pivoine",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "pivoine",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Blush paper, tree peonies and Redouté pink roses in soft tones, rose-gold foil, Mirza calligraphy and Allura script.",
    opening: "A lace-edged tulle veil over the card: the seal breaks and the veil lifts away, petals falling.",
    fit: "Weddings and engagements in powder pink",
    sort: 3,
    hq: [0],
    palettes: [
      {
        name: "Poudre",
        light: "#FAF2EE",
        sky: "#F3DFD9",
        mid: "#EBC6B6",
        deep: "#9C6A5E",
        accent: "#B98474",
        ink: "#4A3237",
      },
    ],
    layout: "signature",
    signature: pivoine,
  },
  {
    code: "SG5",
    slug: "jasmin",
    name: "Jasmin",
    theme: "fiancailles",
    launch: true,
    dark: false,
    scene: "jasmin",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Cool ivory, jasmine (mechmoum), olive branches and white roses, Reem Kufi lettering and Italianno script.",
    opening: "An ivory double door in an arch, tied with a satin bow: the bow comes undone, the doors open.",
    fit: "Weddings and engagements, modern and fresh",
    sort: 4,
    hq: [0],
    palettes: [
      {
        name: "Mechmoum",
        light: "#F6F4EC",
        sky: "#E4E9DC",
        mid: "#E3D3AE",
        deep: "#7D8A72",
        accent: "#A99064",
        ink: "#2E3B33",
      },
    ],
    layout: "signature",
    signature: jasmin,
  },
  {
    code: "SG6",
    slug: "jardin",
    name: "Jardin",
    theme: "fetes",
    launch: true,
    dark: false,
    scene: "jardin",
    event: "birthday",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["birthday"],
    idea: "Ivory paper, Redouté garden roses in many colours, gold confetti, Aref Ruqaa and Great Vibes.",
    opening: "An ivory envelope with a gold wax seal: the flap lifts and the envelope slides away.",
    fit: "Birthdays for all ages",
    sort: 5,
    hq: [0],
    palettes: [
      {
        name: "Jardin",
        light: "#FAF6EF",
        sky: "#F1E6DA",
        mid: "#EBCF96",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#3B3330",
      },
    ],
    layout: "signature",
    signature: jardin,
  },
  {
    code: "SG7",
    slug: "agrumes",
    name: "Agrumes",
    theme: "fetes",
    launch: true,
    dark: false,
    scene: "agrumes",
    event: "birthday",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["birthday"],
    idea: "Bitter oranges, orange blossom, olive and jasmine on warm ivory, gold confetti, Mirza and Parisienne.",
    opening: "An ivory double door in an arch, tied with a honey satin bow.",
    fit: "Birthdays, sunny and fresh",
    sort: 6,
    hq: [0],
    palettes: [
      {
        name: "Agrumes",
        light: "#FBF7EC",
        sky: "#F4E7CF",
        mid: "#EFC98F",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#353B2C",
      },
    ],
    layout: "signature",
    signature: agrumes,
  },
  {
    code: "SG8",
    slug: "horizon",
    name: "Horizon",
    theme: "entreprise",
    launch: true,
    dark: true,
    scene: "horizon",
    event: "conference",
    fonts: { latin: "Outfit", arabic: "Alexandria" },
    eventTypes: ["conference"],
    idea: "Midnight navy, a fine gold grid, Instrument Serif and Outfit, agenda, speakers and registration.",
    opening: "An access badge on a gold lanyard: guests tap it and it lifts away to open the programme.",
    fit: "Conferences, seminars, forums, product launches",
    sort: 7,
    hq: [0],
    palettes: [
      {
        name: "Nuit & or",
        light: "#0F1C2E",
        sky: "#16263B",
        mid: "#D3B26C",
        deep: "#0A1422",
        accent: "#D3B26C",
        ink: "#EEF1F5",
      },
    ],
    layout: "signature",
    signature: horizon,
  },
  {
    code: "SG9",
    slug: "gala",
    name: "Gala",
    theme: "entreprise",
    launch: true,
    dark: true,
    scene: "gala",
    event: "gala",
    fonts: { latin: "Bodoni Moda", arabic: "Reem Kufi" },
    eventTypes: ["conference"],
    idea: "Charcoal and gold, art-deco corners and a sunburst crest, Bodoni Moda and Reem Kufi, no flowers.",
    opening:
      "Art-deco sliding doors in charcoal and gold, closed by a gold seal: they glide apart like a grand entrance.",
    fit: "Gala dinners, award nights, company anniversaries",
    sort: 8,
    hq: [0],
    palettes: [
      {
        name: "Charbon & or",
        light: "#17181C",
        sky: "#202127",
        mid: "#CFA960",
        deep: "#0E0F12",
        accent: "#CFA960",
        ink: "#F2EEE6",
      },
    ],
    layout: "signature",
    signature: gala,
  },
  {
    code: "SG10",
    slug: "emeraude",
    name: "Émeraude",
    theme: "mariage",
    launch: true,
    dark: true,
    scene: "emeraude",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Deep emerald paper, gold foil calligraphy, white Redouté roses and a magnolia, Quran verse and both families.",
    opening: "A gold ring around the seal on emerald paper: the seal breaks and the card opens in a widening circle.",
    fit: "Evening weddings, soirées and kteb",
    sort: 9,
    hq: [0],
    palettes: [
      {
        name: "Émeraude & or",
        light: "#103A2E",
        sky: "#1A4A3B",
        mid: "#D9B56E",
        deep: "#0A2A21",
        accent: "#D9B56E",
        ink: "#F4ECDD",
      },
    ],
    layout: "signature",
    signature: emeraude,
  },
  {
    code: "SG11",
    slug: "bordeaux",
    name: "Bordeaux",
    theme: "mariage",
    launch: true,
    dark: true,
    scene: "bordeaux",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Deep burgundy paper, white roses and lilies, gold foil, Quran verse and both families.",
    opening: "A burgundy envelope with an ivory liner, sealed with gold wax.",
    fit: "Weddings and soirées with a rich, warm evening mood",
    sort: 10,
    hq: [0],
    palettes: [
      {
        name: "Bordeaux & or",
        light: "#4B1420",
        sky: "#5C1C29",
        mid: "#DDB872",
        deep: "#350C15",
        accent: "#DDB872",
        ink: "#F6ECE2",
      },
    ],
    layout: "signature",
    signature: bordeaux,
  },
  {
    code: "SG12",
    slug: "rose-rouge",
    name: "Rose rouge",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "rose-rouge",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Ivory paper, Redouté crimson roses, the names inside a gold arch, Quran verse and both families.",
    opening: "An ivory envelope sealed with crimson wax, framed by red roses.",
    fit: "Weddings, engagements and anniversaries of marriage",
    sort: 11,
    hq: [0],
    palettes: [
      {
        name: "Ivoire & rouge",
        light: "#F8F2E8",
        sky: "#F2E4D8",
        mid: "#EBCF92",
        deep: "#8C1F2E",
        accent: "#A3283A",
        ink: "#3B2326",
      },
    ],
    layout: "signature",
    signature: roseRouge,
  },
  {
    code: "SG13",
    slug: "palais",
    name: "Palais",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "palais",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Ivory palace doors with gilt laurel carving and a garland of white flowers, opening onto a marble hall.",
    opening:
      "A satin bow unties, the carved doors swing open and guests walk into a palace hall with a double staircase and chandeliers.",
    fit: "Grand weddings and soirées",
    sort: 12,
    hq: [0],
    palettes: [
      {
        name: "Ivoire & or",
        light: "#F7F2E9",
        sky: "#F3ECE1",
        mid: "#EBD39C",
        deep: "#A8834A",
        accent: "#BF9A57",
        ink: "#3A3027",
      },
    ],
    layout: "signature",
    signature: palais,
  },
  {
    code: "SG14",
    slug: "sidi-bou",
    name: "Sidi Bou Saïd",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "sidi-bou-said",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The village in watercolour at the edges: bougainvillea, blue doors and moucharabieh, the gulf from the Café des Délices, jasmine.",
    opening:
      "A studded blue door in a whitewashed wall swings open slowly onto a whitewashed stepped alley with blue moucharabieh.",
    fit: "Weddings and engagements by the sea, summer evenings",
    sort: 14,
    hq: [0],
    palettes: [
      {
        name: "Bleu Sidi Bou",
        light: "#F7F8F6",
        sky: "#EAF1F8",
        mid: "#A9CBEA",
        deep: "#1D4E89",
        accent: "#D2508A",
        ink: "#1E3F66",
      },
    ],
    layout: "signature",
    signature: sidiBouSaid,
  },
  {
    code: "SG15",
    slug: "djerba-ile",
    name: "Djerba",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "djerba-ile",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The island in watercolour at the edges: a fishing boat, the flamingos of Guellala, palms, a white door under bougainvillea, the lagoon.",
    opening: "No opening: the invitation appears at once, with a soft rise of the text.",
    fit: "Weddings and engagements by the sea, island weddings",
    sort: 15,
    hq: [0],
    palettes: [
      {
        name: "Lagune",
        light: "#F6F9F9",
        sky: "#E8F3F4",
        mid: "#BFE3EA",
        deep: "#17657A",
        accent: "#EE9AAE",
        ink: "#1D4F5C",
      },
    ],
    layout: "signature",
    signature: djerba,
  },
  {
    code: "SG16",
    slug: "sahara-oasis",
    name: "Sahara",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "sahara-oasis",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Light and airy: a faint watercolour oasis behind the verse, a palm, dates and a caravan at the edges, sage ink on sand-white paper.",
    opening: "No opening: the invitation appears at once, under a faint oasis.",
    fit: "Weddings and engagements in the south, desert evenings",
    sort: 16,
    hq: [0],
    palettes: [
      {
        name: "Oasis",
        light: "#F8F7F3",
        sky: "#EEF1EA",
        mid: "#D8E4DC",
        deep: "#3F6B5E",
        accent: "#C95A9E",
        ink: "#2F4A44",
      },
    ],
    layout: "signature",
    signature: sahara,
  },
  {
    code: "SG17",
    slug: "dar-medina",
    name: "Dar",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "dar-medina",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Ivory doors with champagne carving open onto the white marble patio of a palace in the Tunis medina.",
    opening:
      "A satin bow unties, the carved doors swing open and guests walk into the patio of Dar Ben Abdallah, white marble under blue balconies.",
    fit: "Weddings in the medina, traditional soirées",
    sort: 17,
    hq: [0],
    palettes: [
      {
        name: "Médina",
        light: "#F3F5F4",
        sky: "#EEF1F0",
        mid: "#DCD6C6",
        deep: "#5B6A72",
        accent: "#A0977F",
        ink: "#21323B",
      },
    ],
    layout: "signature",
    signature: dar,
  },
  {
    code: "SG18",
    slug: "fil-dor",
    name: "Fil d'or",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "fil-dor",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "Ivory paper and nothing but gold line: a medina door, harqus bands and the calendar trace themselves as you scroll.",
    opening:
      "A gold line draws an arched medina door by itself, nail by nail; the wax seal appears, breaks, and the leaves swing open onto the light.",
    fit: "Weddings and kteb with a refined, minimal look",
    sort: 18,
    hq: [0],
    palettes: [
      {
        name: "Ivoire & or",
        light: "#FAF6EE",
        sky: "#EFE6D6",
        mid: "#E6C98C",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#2E2924",
      },
    ],
    layout: "signature",
    signature: filDor,
  },
  {
    code: "SG19",
    slug: "sendouk",
    name: "Sendouk",
    theme: "mariage",
    launch: true,
    dark: true,
    scene: "sendouk",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The bride's walnut chest modelled in 3D, set with diamonds and rare stones; brown walnut paper, ivory ink, gold and jewelled sprays.",
    opening:
      "A short 3D film: the walnut sendouk set with diamonds, rubies, emeralds and sapphires opens on its empty velvet inside, loose stones shining on the floor.",
    fit: "Weddings and the jhez, traditional and luminous",
    sort: 19,
    hq: [0],
    palettes: [
      {
        name: "Noyer & or",
        light: "#3B2A20",
        sky: "#4A3628",
        mid: "#D8B46E",
        deep: "#2A1C14",
        accent: "#D8B46E",
        ink: "#F5EBDD",
      },
    ],
    layout: "signature",
    signature: sendouk,
  },
  {
    code: "SG20",
    slug: "nuit-du-henne",
    name: "Nuit du henné",
    theme: "fiancailles",
    launch: true,
    dark: false,
    scene: "nuit-du-henne",
    event: "henna",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The henna night: harqus bands drawn in gold, orange blossom and jasmine on rosy ivory.",
    opening: "No opening: the invitation shows at once, the harqus bands draw themselves in gold as the guest scrolls.",
    fit: "Henna night, outiya, hammam and the small ceremonies of the wedding week",
    sort: 20,
    hq: [0],
    palettes: [
      {
        name: "Rose & or",
        light: "#FBF5EE",
        sky: "#F2E2D7",
        mid: "#E6C98C",
        deep: "#A8834A",
        accent: "#B8914F",
        ink: "#3B2E2A",
      },
    ],
    layout: "signature",
    signature: henne,
  },
  {
    code: "SG21",
    slug: "hikayetna",
    name: "Hikayetna",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "hikayetna",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "The book of our story (حكايتنا): an old parchment page, stained and burnt at the edges, with old candles burning at the edges.",
    opening:
      "A short 3D film: an ivory book tooled in gold with a painted jasmine sprig lies on a linen cloth; the cover opens, two leaves turn and we come down into the first page.",
    fit: "Weddings and engagements told as a love story, warm and romantic",
    sort: 21,
    hq: [0],
    palettes: [
      {
        name: "Parchemin & cuir",
        light: "#F5EAD2",
        sky: "#DCC79C",
        mid: "#E6C98C",
        deep: "#8E3A33",
        accent: "#B8914F",
        ink: "#3E2C1C",
      },
    ],
    layout: "signature",
    signature: hikayetna,
  },
];

/** Palettes 2, 3... of a Signature template come from its style's colour variants. */
function withVariantPalettes(t: TemplateDefinition): TemplateDefinition {
  const v = t.signature?.variants;
  if (!v?.length) return t;
  return {
    ...t,
    palettes: [
      ...t.palettes,
      ...v.map(({ name, colours: c }) => ({
        name,
        light: c.paper,
        sky: c.ribbon,
        mid: c.gold[2],
        deep: c.gold[0],
        accent: c.gold[1],
        ink: c.ink,
      })),
    ],
    // each extra palette has its own thumbnail (scripts/thumbs/floral.py writes palette-2, palette-3...)
    hq: [...(t.hq ?? []), ...v.map((_, i) => t.palettes.length + i)],
  };
}

export const SIGNATURE_TEMPLATES: TemplateDefinition[] = [...BASE_TEMPLATES, ...FILM_TEMPLATES].map(
  withVariantPalettes,
);

/** Dec 7 2026, Mohamed: birthdays are hidden from the catalogue for now (they still render and stay editable). */
export const HIDDEN_SIGNATURE_CODES: readonly string[] = ["SG6", "SG7"];
