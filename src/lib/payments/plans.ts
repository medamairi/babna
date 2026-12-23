/**
 * One price for every template, plus paid options. The database (`plans`, `addons`) is the source of
 * truth for what an order costs: `create_order` prices it on the server. This mirror only drives the
 * display; tests/sql/checkout.test.ts keeps it equal to the database after all migrations.
 */
export const PLAN = {
  key: "essentiel",
  /** TND in millimes. */
  price: 59000,
  ceremonies: 10,
} as const;

/**
 * Paid options on sale. Everything listed here shows on the pricing page, so add an option only once it
 * works. Checkout also needs its `addons` row to be active, and its texts live in `pricing.addons`.
 */
export const ADDONS = [{ key: "custom_link", price: 10000 }] as const satisfies readonly { key: string; price: number }[];
/**
 * Decided but not on sale yet: the pricing page announces it, checkout does not know it. When the opening video works
 * (PR 55), move its line to ADDONS and its texts to `pricing.addons`.
 */
export const COMING_ADDONS = [{ key: "opening_video", price: 15000 }] as const;

export type AddonKey = (typeof ADDONS)[number]["key"];

/** Keeps only the options this version of the site knows (the database may hold others). */
export const knownAddons = (keys: readonly string[] | null | undefined): AddonKey[] =>
  ADDONS.filter((a) => keys?.includes(a.key)).map((a) => a.key);

export const addonPrice = (key: AddonKey) => ADDONS.find((a) => a.key === key)!.price;

/** Tunisian VAT included in displayed prices. */
export const VAT_RATE = 0.19;

export type PromoPreview = { kind: "percent" | "amount"; value: number } | null;

export interface Quote {
  /** Invitation (unless it is already paid) and options, before the promo code. */
  price: number;
  discount: number;
  total: number;
  vatIncluded: number;
}

/** Same rules as `create_order` in SQL, for the live summary on the checkout page. */
export function quote(opts: { addons?: readonly AddonKey[]; promo?: PromoPreview; live?: boolean } = {}): Quote {
  const price = (opts.live ? 0 : PLAN.price) + (opts.addons ?? []).reduce((sum, k) => sum + addonPrice(k), 0);
  let discount = 0;
  if (opts.promo) {
    const v = Math.max(0, opts.promo.value);
    discount = opts.promo.kind === "percent" ? Math.floor((price * Math.min(v, 100)) / 100) : Math.min(v, price);
  }
  const total = price - discount;
  return { price, discount, total, vatIncluded: Math.round((total * VAT_RATE) / (1 + VAT_RATE)) };
}
