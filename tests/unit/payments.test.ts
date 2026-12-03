import { describe, expect, it } from "vitest";
import { ManualProvider, manualProviderFromEnv } from "@/lib/payments/manual";
import { formatTnd, InvalidTransition, needsAlert, nextStatus, orderReference } from "@/lib/payments/order-state";

const order = { id: "o1", reference: "BAB-1001", amount: 129000, currency: "TND" as const, status: "pending" as const };

describe("order state machine", () => {
  it("follows the manual payment path", () => {
    let s = nextStatus("pending", "proof_uploaded");
    expect(s).toBe("awaiting_confirmation");
    s = nextStatus(s, "admin_rejected");
    expect(s).toBe("rejected");
    s = nextStatus(s, "proof_uploaded");
    s = nextStatus(s, "admin_confirmed");
    expect(s).toBe("paid");
    expect(nextStatus(s, "refund")).toBe("refunded");
  });
  it("refuses shortcuts", () => {
    expect(() => nextStatus("pending", "admin_confirmed")).toThrow(InvalidTransition);
    expect(() => nextStatus("refunded", "webhook_paid")).toThrow(InvalidTransition);
  });
  it("alerts after 2 hours awaiting confirmation", () => {
    const t0 = new Date("2027-01-01T10:00:00Z");
    expect(needsAlert("awaiting_confirmation", t0, new Date("2027-01-01T11:59:00Z"))).toBe(false);
    expect(needsAlert("awaiting_confirmation", t0, new Date("2027-01-01T12:01:00Z"))).toBe(true);
    expect(needsAlert("paid", t0, new Date("2027-01-02T00:00:00Z"))).toBe(false);
  });
  it("formats references and TND amounts", () => {
    expect(orderReference(7)).toBe("BAB-0007");
    expect(formatTnd(129000)).toMatch(/129/);
  });
});

describe("ManualProvider", () => {
  const provider = new ManualProvider({ flouci: "20000000", d17: "D17-123", rib: "TN59 0000" });
  it("lists the configured methods", async () => {
    const c = await provider.createCheckout(order);
    expect(c.methods.map((m) => m.method)).toEqual(["flouci", "d17", "transfer"]);
    expect(c.reference).toBe("BAB-1001");
  });
  it("only an admin decision verifies a payment", async () => {
    expect(await provider.verify(order, undefined)).toEqual({ status: "pending" });
    expect(await provider.verify(order, { decision: "confirm" })).toEqual({ status: "pending" });
    expect(await provider.verify(order, { decision: "confirm", adminId: "a1" })).toMatchObject({ status: "paid" });
    expect(await provider.verify(order, { decision: "reject", adminId: "a1" })).toMatchObject({ status: "failed" });
  });
});

describe("bank transfer details from the environment", () => {
  const order = { id: "o", reference: "BAB-1001", amount: 129000, currency: "TND" as const, status: "pending" as const };
  it("shows the account holder next to the RIB when set", async () => {
    const res = await manualProviderFromEnv({ PAYMENT_RIB: "0403", PAYMENT_RIB_HOLDER: " MOHAMED AMAIRI " }).createCheckout(order);
    expect("methods" in res && res.methods).toEqual([{ method: "transfer", destination: "0403", holder: "MOHAMED AMAIRI" }]);
  });
  it("leaves the holder out when not set", async () => {
    const res = await manualProviderFromEnv({ PAYMENT_RIB: "0403" }).createCheckout(order);
    expect("methods" in res && res.methods).toEqual([{ method: "transfer", destination: "0403" }]);
  });
});
