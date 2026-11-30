import { Alexandria, Instrument_Serif, Outfit, Readex_Pro, Tajawal } from "next/font/google";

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

export const templateFontVars = [instrument, outfit, alexandria, readex, tajawal].map((f) => f.variable).join(" ");

const VAR_BY_FONT: Record<string, string> = {
  "Instrument Serif": "var(--tf-instrument)",
  Outfit: "var(--tf-outfit)",
  Alexandria: "var(--tf-alexandria)",
  "Readex Pro": "var(--tf-readex)",
  Tajawal: "var(--tf-tajawal)",
};

export const fontVar = (name: string) => VAR_BY_FONT[name] ?? "system-ui";
