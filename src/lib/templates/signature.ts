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

const JASMINE_SOFT = "saturate(.75) brightness(1.18) contrast(.9)";

/** SG2: white magnolia, Madonna lily and white peony on champagne ivory, sealed envelope with a pearl seal. */
const magnolia: SignatureStyle = {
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
  fonts: { arDisplay: "Gulzar", frDisplay: "Parisienne", arWeight: 400, tallAr: true, scaleAr: 0.84, scaleFr: 0.92 },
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
  gate: "envelope",
  fonts: { arDisplay: "Mirza", frDisplay: "Allura", scaleAr: 0.9, scaleFr: 1.08 },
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
  fonts: { arDisplay: "Reem Kufi", frDisplay: "Italianno", arWeight: 600, scaleAr: 0.8, scaleFr: 1.28 },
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
    opening: "A gatefold card tied with a sage satin ribbon and a gold wax seal.",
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
    opening: "A blush envelope with a rose-gold wax seal: the flap lifts and the envelope slides away.",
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
    opening: "A gatefold card tied with a sage ribbon and a sage-green wax seal.",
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
];
