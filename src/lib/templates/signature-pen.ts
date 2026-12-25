import type { SignatureStyle, SignatureVariant, TemplateDefinition } from "./types";

/**
 * SG44 À la plume (Dec 25 2026). Mohamed: "Can we do another template but with a traditional pen writing the
 * invitation?" A goose quill (French) or a reed qalam (Arabic) dips into a crystal inkwell and writes the invitation by
 * hand on cotton paper: the couple's own names and date, letter after letter. Three inks on the same paper. The quill is
 * a Canva AI photo, the inkwell a Blender render, the qalam and the paper are computed
 * (design/signature/_generator/plume); the jasmine is the photo already used on SG5.
 */
const encre: SignatureStyle = {
  emblem: "heart",
  calFrame: { kind: "cartouche" },
  paper: "#FFFCF5",
  ink: "#33231B",
  inkSoft: "#6E594A",
  penInk: "#2C1B14",
  gold: ["#7E5A24", "#A97F3C", "#D6B26E"],
  ribbon: "#EADCC2",
  ribbonEdge: "#C9B48C",
  seal: "gold",
  sealInk: "#5B3A10",
  verse: "rum-21",
  swatches: ["#F9EFDD", "#B98F4B", "#5B4636", "#8C9A78"],
  heart: "#A8574E",
  gate: "pen",
  real: { paper: "/signature/plume/paper.webp" },
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Pinyon Script" },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [
      { src: "ph-jasmine", w: 190, left: -54, bottom: -44, rot: 16, sway: 10 },
      { src: "ph-jasmine", w: 168, right: -56, bottom: -48, rot: -20, sway: 12, flip: true },
    ],
    print: [],
  },
  variants: [],
};

/** The other inks: the paper stays, the words and the titles change. */
const ink = (name: string, colours: Partial<SignatureVariant>): { name: string; colours: SignatureVariant } => ({
  name,
  colours: {
    paper: encre.paper,
    ink: encre.ink,
    inkSoft: encre.inkSoft,
    gold: encre.gold,
    ribbon: encre.ribbon,
    ribbonEdge: encre.ribbonEdge,
    seal: encre.seal,
    sealInk: encre.sealInk,
    ...colours,
  },
});

encre.variants = [
  ink("Encre grenat", { ink: "#5E1626", inkSoft: "#85505A", penInk: "#6E1428", ribbon: "#EED9D3", heart: "#A32C44" }),
  ink("Encre bleue", { ink: "#1D3157", inkSoft: "#566482", penInk: "#1B3262", ribbon: "#DCE2EA", heart: "#3D5C97" }),
];

export const PEN_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG44",
    slug: "a-la-plume",
    name: "À la plume",
    theme: "mariage",
    launch: true,
    dark: false,
    scene: "a-la-plume",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "An invitation written by hand before the guest's eyes: a feather quill in French, a reed pen in Arabic, on ivory cotton paper beside a crystal inkwell and a sprig of jasmine.",
    opening:
      "The pen lies beside its inkwell. On the tap it rises, dips into the ink and writes the whole invitation, letter after letter, the couple's names and date included; the camera follows the nib, then steps back to the finished sheet.",
    fit: "Weddings and engagements with a classic, romantic taste; lovers of calligraphy, in French and in Arabic",
    sort: 44,
    hq: [0],
    palettes: [
      {
        name: "Encre sépia",
        light: "#FCF6EA",
        sky: "#EADCC2",
        mid: "#D6B26E",
        deep: "#7E5A24",
        accent: "#A97F3C",
        ink: "#33231B",
      },
    ],
    layout: "signature",
    signature: encre,
  },
];
