// The Arabic text font is not preloaded: it made every French page fetch 100 KB it never uses, and Arabic pages find it
// in the stylesheet. The title font is (22 KB more): when it came late, the Arabic home page jumped by a line.
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Instrument_Serif, Readex_Pro } from "next/font/google";

export const readex = Readex_Pro({ subsets: ["latin", "arabic"], variable: "--font-readex", display: "swap" });
export const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});
export const plexAr = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-ar",
  preload: false,
  display: "swap",
});
export const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
});

export const siteFontVars = [readex.variable, plex.variable, plexAr.variable, instrument.variable].join(" ");
