import { describe, expect, it } from "vitest";
import { autoSlug, checkSlug, slugify } from "@/lib/slug";

describe("slugs", () => {
  it("slugifies French names", () => {
    expect(slugify("Amira & Youssef")).toBe("amira-youssef");
    expect(slugify("Héla et Sélim")).toBe("hela-et-selim");
  });
  it("rejects reserved words and bad formats", () => {
    expect(checkSlug("fr")).toEqual({ ok: false, reason: "format" });
    expect(checkSlug("admin")).toEqual({ ok: false, reason: "reserved" });
    expect(checkSlug("modeles")).toEqual({ ok: false, reason: "reserved" });
    expect(checkSlug("Amira")).toEqual({ ok: false, reason: "format" });
    expect(checkSlug("a--b")).toEqual({ ok: false, reason: "format" });
    expect(checkSlug("demo-lagune")).toEqual({ ok: false, reason: "reserved" });
    expect(checkSlug("amira-youssef")).toEqual({ ok: true });
  });
  it("adds a short random suffix to auto slugs", () => {
    const s = autoSlug("Amira & Youssef", () => 0);
    expect(s).toBe("amira-youssef-aaa");
    expect(autoSlug("أميرة و يوسف", () => 1)).toBe("invitation-bbb");
  });
});
