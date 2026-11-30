import { describe, expect, it } from "vitest";
import { mabroukLink, normalisePhone } from "@/lib/whatsapp";

describe("WhatsApp links", () => {
  it("normalises Tunisian numbers", () => {
    expect(normalisePhone("20 123 456")).toBe("21620123456");
    expect(normalisePhone("+216 20 123 456")).toBe("21620123456");
    expect(normalisePhone("0033 6 12 34 56 78")).toBe("33612345678");
  });
  it("builds the Mabrouk link with the guest's name", () => {
    const url = mabroukLink("+216 20 123 456", "Mabrouk ! ألف مبروك", "Sami");
    expect(url.startsWith("https://wa.me/21620123456?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe("Mabrouk ! ألف مبروك\n— Sami");
  });
});
