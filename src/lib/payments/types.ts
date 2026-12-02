export type Currency = "TND" | "EUR";

export type OrderStatus =
  | "pending" // created, waiting for the host to pay
  | "awaiting_confirmation" // proof uploaded (manual) or gateway processing
  | "paid"
  | "rejected" // admin rejected the proof; host can upload a new one
  | "cancelled"
  | "refunded";

export type ManualMethod = "flouci" | "d17" | "transfer";

export interface Order {
  id: string;
  reference: string; // BAB-2481
  amount: number; // in millimes for TND (3 decimals), cents for EUR
  currency: Currency;
  status: OrderStatus;
}

export interface CheckoutInstructions {
  reference: string;
  amount: number;
  currency: Currency;
  methods: { method: ManualMethod; destination: string; holder?: string }[];
}

export type VerifyResult =
  { status: "paid"; providerRef: string } | { status: "pending" } | { status: "failed"; reason: string };

/**
 * One interface for every way of getting paid. ManualProvider ships at launch; Konnect,
 * Flouci API, ClicToPay or Stripe plug in later without touching the rest of the code.
 * Rule: only the server (a verified webhook or an admin confirmation) can mark an order paid.
 */
export interface PaymentProvider {
  readonly key: "manual" | "konnect" | "flouci" | "clictopay" | "stripe";
  createCheckout(order: Order): Promise<CheckoutInstructions | { redirectUrl: string }>;
  verify(order: Order, input: unknown): Promise<VerifyResult>;
}
