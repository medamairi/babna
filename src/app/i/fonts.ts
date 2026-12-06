import {
  Alexandria,
  Amiri,
  Amiri_Quran,
  Aref_Ruqaa,
  Cormorant_Garamond,
  Instrument_Serif,
  Outfit,
  Pinyon_Script,
  Readex_Pro,
  Tajawal,
} from "next/font/google";

// Template font pairs (catalogue v2). Not preloaded: only the pair a template uses is applied.
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--tf-instrument",
  preload: false,
  display: "swap",
});
const outfit = Outfit({ subsets: ["latin"], variable: "--tf-outfit", preload: false, display: "swap" });
const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--tf-alexandria",
  preload: false,
  display: "swap",
});
const readex = Readex_Pro({ subsets: ["arabic", "latin"], variable: "--tf-readex", preload: false, display: "swap" });
const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--tf-tajawal",
  preload: false,
  display: "swap",
});

// Arabic display pair for weddings and engagements (Dec 2026 polish): Ruqaa calligraphy for names, Amiri naskh for text.
const ruqaa = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--tf-ruqaa",
  preload: false,
  display: "swap",
});
const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--tf-amiri",
  preload: false,
  display: "swap",
});

// Signature collection (Dec 2026): Quranic script for the verse, Garamond and a copperplate script for French.
const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--tf-amiri-quran",
  preload: false,
  display: "swap",
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--tf-cormorant",
  preload: false,
  display: "swap",
});
const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--tf-pinyon",
  preload: false,
  display: "swap",
});

export const templateFontVars = [instrument, outfit, alexandria, readex, tajawal, ruqaa, amiri, amiriQuran, cormorant, pinyon]
  .map((f) => f.variable)
  .join(" ");

const VAR_BY_FONT: Record<string, string> = {
  "Instrument Serif": "var(--tf-instrument)",
  Outfit: "var(--tf-outfit)",
  Alexandria: "var(--tf-alexandria)",
  "Readex Pro": "var(--tf-readex)",
  Tajawal: "var(--tf-tajawal)",
  "Aref Ruqaa": "var(--tf-ruqaa)",
  Amiri: "var(--tf-amiri)",
  "Amiri Quran": "var(--tf-amiri-quran)",
  "Cormorant Garamond": "var(--tf-cormorant)",
  "Pinyon Script": "var(--tf-pinyon)",
};

export const fontVar = (name: string) => VAR_BY_FONT[name] ?? "system-ui";
