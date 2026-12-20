import type { SignatureStyle, TemplateDefinition } from "./types";

/**
 * SG42 Sceau de minuit (Dec 20 2026). Mohamed shared a Zareqia reel ("Ok now I want exactly something like that"):
 * an ivory envelope edged in gold and closed with a navy wax seal opens onto a navy card in a baroque gold frame,
 * then a navy page framed in gold down both sides, a gold heart to scratch for the date, countdown, programme, venue,
 * dress code and answer. Built the same way, with our own pictures (Canva AI, Pro): the envelope with a rose pressed
 * in the seal, the framed card as a nine-slice (so it fits every screen) whose rails run down the whole page. No
 * flowers: the gold frame is the decoration. One palette, navy and gold, the client's dark choice for a wedding.
 */

const S = "/signature/sealed";

const minuit: SignatureStyle = {
  emblem: "heart",
  foil: ["#8C6A2C", "#C9A256", "#EBD08C"],
  calFrame: { kind: "cartouche" },
  paper: "#142046",
  ink: "#F4EFE4",
  inkSoft: "#C9C3B4",
  gold: ["#A8853F", "#D9BE7E", "#F3E2B0"],
  ribbon: "#1D2A55",
  ribbonEdge: "#3A4A7A",
  seal: "blue",
  sealInk: "#D9BE7E",
  tone: "dark",
  verse: "rum-21",
  swatches: ["#142046", "#F4EFE4", "#D9BE7E", "#6E7FA8"],
  heart: "#D9BE7E",
  gate: "sealed",
  sealed: `${S}/minuit`,
  heartDate: true,
  fonts: { arDisplay: "Aref Ruqaa", frDisplay: "Great Vibes" },
  flora: {
    coverLeft: [],
    coverRight: [],
    heroTop: [],
    heroBottom: [],
    calendar: [],
    programme: [],
    dress: [],
    closing: [],
    print: [],
  },
};

export const SEALED_TEMPLATES: TemplateDefinition[] = [
  {
    code: "SG42",
    slug: "sceau-de-minuit",
    name: "Sceau de minuit",
    theme: "mariage",
    launch: true,
    dark: true,
    scene: "sceau-de-minuit",
    event: "wedding",
    fonts: { latin: "Cormorant Garamond", arabic: "Amiri" },
    eventTypes: ["wedding", "engagement"],
    idea: "An ivory envelope edged in gold filigree and sealed with navy wax, opening onto a navy card in a baroque gold frame; a gold heart to scratch for the date.",
    opening:
      "The whole screen is an ivory envelope with a navy wax seal. The seal catches the light, the flap folds up, a navy card in a baroque gold frame rises out of the pocket and grows until its frame is the frame of the screen, where the names are written.",
    fit: "Elegant evening weddings and engagements, classic and royal",
    sort: 42,
    hq: [0],
    palettes: [
      {
        name: "Minuit & or",
        light: "#142046",
        sky: "#1D2A55",
        mid: "#F3E2B0",
        deep: "#A8853F",
        accent: "#D9BE7E",
        ink: "#F4EFE4",
      },
    ],
    layout: "signature",
    signature: minuit,
  },
];
