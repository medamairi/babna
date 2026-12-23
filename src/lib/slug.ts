/**
 * Invitation slugs live at the root of the site (babna.tn/<slug>), so they must never
 * clash with site routes or words we may need later.
 */
export const RESERVED_SLUGS = new Set([
  "fr",
  "ar",
  "en",
  "i",
  "g",
  "api",
  "admin",
  "app",
  "compte",
  "account",
  "auth",
  "login",
  "connexion",
  "inscription",
  "signup",
  "modeles",
  "templates",
  "tarifs",
  "pricing",
  "aide",
  "help",
  "faq",
  "contact",
  "legal",
  "cgu",
  "cgv",
  "confidentialite",
  "privacy",
  "blog",
  "demo",
  "pro",
  "partenaires",
  "partners",
  "checkout",
  "paiement",
  "editor",
  "editeur",
  "static",
  "assets",
  "brand",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "favicon.svg",
  "manifest.webmanifest",
  "babna",
  "www",
  "mail",
  "support",
  "status",
]);

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/;

export type SlugCheck = { ok: true } | { ok: false; reason: "format" | "reserved" };

export function checkSlug(slug: string): SlugCheck {
  if (!SLUG_RE.test(slug) || slug.includes("--")) return { ok: false, reason: "format" };
  // "demo-…" links are the catalogue demos.
  if (RESERVED_SLUGS.has(slug) || slug.startsWith("demo-")) return { ok: false, reason: "reserved" };
  return { ok: true };
}

/** "Amira & Youssef" -> "amira-youssef". Arabic-only names give an empty base. */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i

export function randomCode(length: number, rand: (n: number) => number = cryptoRandom): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[rand(ALPHABET.length)];
  return out;
}

function cryptoRandom(n: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % n;
}

/** Slug every invitation starts with: "amira-youssef-7k2". The paid option "Nom de lien personnalisé" replaces it. */
export function autoSlug(names: string, rand?: (n: number) => number): string {
  const base = slugify(names) || "invitation";
  return `${base}-${randomCode(3, rand)}`;
}
