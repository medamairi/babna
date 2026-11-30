import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLANS, quote, upgradeTargets } from "@/lib/payments/plans";
import { sniffProof } from "@/lib/payments/proof";

describe("plans mirror the database seed", () => {
  it("has the same TND prices as supabase/seed.sql", () => {
    const seed = readFileSync("supabase/seed.sql", "utf8");
    for (const p of PLANS) {
      const m = new RegExp(`\\('${p.key}',[^\\n]*"TND":(\\d+)`).exec(seed);
      expect(m?.[1], p.key).toBe(String(p.price));
    }
  });
});

describe("quote (same rules as create_order)", () => {
  it("applies the launch offer to Prestige only", () => {
    expect(quote("prestige", { launchOfferActive: true })).toMatchObject({ price: 129000, launchOffer: true, total: 129000 });
    expect(quote("prestige", { launchOfferActive: false }).total).toBe(249000);
    expect(quote("premium", { launchOfferActive: true }).launchOffer).toBe(false);
  });

  it("applies percent and amount promos without going below zero", () => {
    expect(quote("prestige", { launchOfferActive: true, promo: { kind: "percent", value: 10 } })).toMatchObject({ discount: 12900, total: 116100 });
    expect(quote("essentiel", { promo: { kind: "amount", value: 100000 } }).total).toBe(0);
  });

  it("charges only the difference for an upgrade", () => {
    expect(quote("premium", { currentPlan: "essentiel", launchOfferActive: true })).toMatchObject({ total: 70000, upgrade: true, launchOffer: false });
    expect(upgradeTargets("premium").map((p) => p.key)).toEqual(["prestige"]);
    expect(upgradeTargets("prestige")).toEqual([]);
  });

  it("shows the VAT included in the total", () => {
    expect(quote("premium").vatIncluded).toBe(20597);
  });
});

describe("payment proof type check", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  it("recognises screenshots and PDFs by their bytes", () => {
    expect(sniffProof(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
    expect(sniffProof(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.mime).toBe("image/png");
    expect(sniffProof(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))?.mime).toBe("image/webp");
    expect(sniffProof(new TextEncoder().encode("%PDF-1.7\n%âãÏÓ"))?.mime).toBe("application/pdf");
  });
  it("refuses anything else, whatever the file name says", () => {
    expect(sniffProof(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(sniffProof(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(sniffProof(new Uint8Array(4))).toBeNull();
  });
});
