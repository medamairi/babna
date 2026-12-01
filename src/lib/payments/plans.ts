/**
 * Plans as shown on the pricing and checkout pages. The database (`plans`, `app_settings`) is the
 * source of truth for what an order costs: `create_order` prices it on the server. This mirror only
 * drives the display; a unit test keeps it equal to `supabase/seed.sql`.
 */
export type PlanKey = "essentiel" | "premium" | "prestige";

export interface PlanInfo {
  key: PlanKey;
  /** TND in millimes. */
  price: number;
  ceremonies: number;
  guests: number | null;
  gallery: boolean;
  opening3d: boolean;
  customSlug: boolean;
  removeFooter: boolean;
}

export const PLANS: PlanInfo[] = [
  { key: "essentiel", price: 59000, ceremonies: 1, guests: 200, gallery: false, opening3d: false, customSlug: false, removeFooter: false },
  { key: "premium", price: 129000, ceremonies: 5, guests: 600, gallery: true, opening3d: false, customSlug: false, removeFooter: false },
  { key: "prestige", price: 249000, ceremonies: 10, guests: null, gallery: true, opening3d: true, customSlug: true, removeFooter: true },
];

export const LAUNCH_OFFER = { plan: "prestige" as PlanKey, priceOf: "premium" as PlanKey, limit: 100 };

/** Tunisian VAT included in displayed prices. */
export const VAT_RATE = 0.19;

export const getPlan = (key: string) => PLANS.find((p) => p.key === key);

export type PromoPreview = { kind: "percent" | "amount"; value: number } | null;

export interface Quote {
  listPrice: number;
  price: number; // after launch offer or upgrade credit
  discount: number;
  total: number;
  vatIncluded: number;
  launchOffer: boolean;
  upgrade: boolean;
}

/** Same rules as `create_order` in SQL, for the live summary on the checkout page. */
export function quote(
  planKey: PlanKey,
  opts: { promo?: PromoPreview; launchOfferActive?: boolean; currentPlan?: PlanKey | null } = {},
): Quote {
  const plan = getPlan(planKey)!;
  const listPrice = plan.price;
  let price = listPrice;
  let launchOffer = false;
  const upgrade = Boolean(opts.currentPlan);
  if (upgrade) {
    price = listPrice - getPlan(opts.currentPlan!)!.price;
  } else if (opts.launchOfferActive && planKey === LAUNCH_OFFER.plan) {
    price = getPlan(LAUNCH_OFFER.priceOf)!.price;
    launchOffer = true;
  }
  let discount = 0;
  if (opts.promo) {
    const v = Math.max(0, opts.promo.value);
    discount = opts.promo.kind === "percent" ? Math.floor((price * Math.min(v, 100)) / 100) : Math.min(v, price);
  }
  const total = price - discount;
  return { listPrice, price, discount, total, vatIncluded: Math.round((total * VAT_RATE) / (1 + VAT_RATE)), launchOffer, upgrade };
}

/** Plans a live invitation can move up to. */
export const upgradeTargets = (current: PlanKey) => {
  const i = PLANS.findIndex((p) => p.key === current);
  return PLANS.slice(i + 1);
};
