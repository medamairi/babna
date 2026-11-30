import type { ThemeKey } from "./types";

/** Groups of the light library v4, in catalogue order. */
export const THEMES: { key: ThemeKey; fr: string; ar: string }[] = [
  { key: "mariage", fr: "Mariage · soirée", ar: "زفاف · سهرة" },
  { key: "fiancailles", fr: "Fiançailles, henné & jour", ar: "خطوبة، حنّة ونهار" },
  { key: "fetes", fr: "Fêtes & anniversaires", ar: "حفلات وأعياد ميلاد" },
  { key: "entreprise", fr: "Conférences & entreprise", ar: "مؤتمرات وشركات" },
];
