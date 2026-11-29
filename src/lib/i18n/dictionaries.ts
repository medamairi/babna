import "server-only";
import type { Locale } from "./config";
import fr from "@/messages/fr.json";

const loaders = {
  fr: () => import("@/messages/fr.json").then((m) => m.default),
  ar: () => import("@/messages/ar.json").then((m) => m.default),
} satisfies Record<Locale, () => Promise<Dictionary>>;

export type Dictionary = typeof fr;

export const getDictionary = (locale: Locale): Promise<Dictionary> => loaders[locale]();
