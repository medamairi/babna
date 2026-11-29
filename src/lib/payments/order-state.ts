import type { OrderStatus } from "./types";

type Event = "proof_uploaded" | "admin_confirmed" | "admin_rejected" | "webhook_paid" | "cancel" | "refund";

const TRANSITIONS: Record<OrderStatus, Partial<Record<Event, OrderStatus>>> = {
  pending: { proof_uploaded: "awaiting_confirmation", webhook_paid: "paid", cancel: "cancelled" },
  awaiting_confirmation: {
    admin_confirmed: "paid",
    admin_rejected: "rejected",
    webhook_paid: "paid",
    cancel: "cancelled",
  },
  rejected: { proof_uploaded: "awaiting_confirmation", cancel: "cancelled" },
  paid: { refund: "refunded" },
  cancelled: {},
  refunded: {},
};

export class InvalidTransition extends Error {
  constructor(from: OrderStatus, event: Event) {
    super(`Order cannot go from "${from}" on "${event}"`);
  }
}

export function nextStatus(from: OrderStatus, event: Event): OrderStatus {
  const to = TRANSITIONS[from][event];
  if (!to) throw new InvalidTransition(from, event);
  return to;
}

/** Orders waiting for confirmation longer than this trigger a host reminder and a team alert (F-PAY-04). */
export const CONFIRMATION_ALERT_MS = 2 * 60 * 60 * 1000;

export function needsAlert(status: OrderStatus, proofUploadedAt: Date, now = new Date()): boolean {
  return status === "awaiting_confirmation" && now.getTime() - proofUploadedAt.getTime() > CONFIRMATION_ALERT_MS;
}

/** BAB-2481 style reference, easy to type in a transfer note. */
export function orderReference(seq: number): string {
  return `BAB-${String(seq).padStart(4, "0")}`;
}

/** TND amounts are stored in millimes (1 TND = 1000 millimes). */
export function formatTnd(millimes: number, locale: "fr" | "ar" = "fr"): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-TN" : "fr-TN", {
    style: "currency",
    currency: "TND",
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
    numberingSystem: "latn",
  }).format(millimes / 1000);
}
