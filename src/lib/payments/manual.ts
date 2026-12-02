import type { CheckoutInstructions, Order, PaymentProvider, VerifyResult } from "./types";

export interface ManualConfig {
  flouci?: string;
  d17?: string;
  rib?: string;
  /** Account holder name shown next to the RIB. */
  ribHolder?: string;
}

export interface AdminDecision {
  decision: "confirm" | "reject";
  adminId: string;
  note?: string;
}

/**
 * Manual payment (launch): the host pays by Flouci, D17 or bank transfer with the order
 * reference, uploads a screenshot, and an admin confirms it in the back-office.
 */
export class ManualProvider implements PaymentProvider {
  readonly key = "manual" as const;
  constructor(private readonly config: ManualConfig) {}

  async createCheckout(order: Order): Promise<CheckoutInstructions> {
    const methods: CheckoutInstructions["methods"] = [];
    if (this.config.flouci) methods.push({ method: "flouci", destination: this.config.flouci });
    if (this.config.d17) methods.push({ method: "d17", destination: this.config.d17 });
    if (this.config.rib)
      methods.push({ method: "transfer", destination: this.config.rib, ...(this.config.ribHolder ? { holder: this.config.ribHolder } : {}) });
    return { reference: order.reference, amount: order.amount, currency: order.currency, methods };
  }

  /** Only an admin decision verifies a manual payment. Anything else stays pending. */
  async verify(order: Order, input: unknown): Promise<VerifyResult> {
    const d = input as Partial<AdminDecision> | undefined;
    if (!d?.adminId || (d.decision !== "confirm" && d.decision !== "reject")) return { status: "pending" };
    if (d.decision === "reject") return { status: "failed", reason: d.note ?? "rejected_by_admin" };
    return { status: "paid", providerRef: `manual:${order.reference}:${d.adminId}` };
  }
}

export function manualProviderFromEnv(env: Record<string, string | undefined> = process.env) {
  return new ManualProvider({
    flouci: env.PAYMENT_FLOUCI_NUMBER || undefined,
    d17: env.PAYMENT_D17_NUMBER || undefined,
    rib: env.PAYMENT_RIB || undefined,
    ribHolder: env.PAYMENT_RIB_HOLDER?.trim() || undefined,
  });
}
