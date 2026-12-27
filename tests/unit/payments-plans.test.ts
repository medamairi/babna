import { describe, expect, it } from "vitest";
import { knownAddons, quote } from "@/lib/payments/plans";
import { sniffProof } from "@/lib/payments/proof";

describe("quote (same rules as create_order)", () => {
  it("charges 59 TND, plus the options", () => {
    expect(quote().total).toBe(59000);
    expect(quote({ addons: ["custom_link"] }).total).toBe(69000);
    expect(quote({ addons: ["custom_link", "opening_video"] }).total).toBe(84000);
  });

  it("charges only the options once the invitation is live", () => {
    expect(quote({ addons: ["custom_link"], live: true }).total).toBe(10000);
  });

  it("applies percent and amount promos without going below zero", () => {
    expect(quote({ promo: { kind: "percent", value: 10 } })).toMatchObject({ discount: 5900, total: 53100 });
    expect(quote({ promo: { kind: "amount", value: 100000 } }).total).toBe(0);
  });

  it("shows the VAT included in the total", () => {
    expect(quote().vatIncluded).toBe(9420);
  });

  it("ignores options this version of the site does not know", () => {
    expect(knownAddons(["door_qr", "custom_link"])).toEqual(["custom_link"]);
    expect(knownAddons(null)).toEqual([]);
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
