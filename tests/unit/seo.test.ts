import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { pageMetadata } from "@/lib/site/seo";
import { proxy } from "@/proxy";
import ar from "@/messages/ar.json";
import fr from "@/messages/fr.json";

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://babna.tn"));
afterEach(() => vi.unstubAllEnvs());

describe("search engines", () => {
  it("lists each public page in both languages, and nothing private", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain("https://babna.tn/fr");
    expect(urls).toContain("https://babna.tn/ar/modeles");
    for (const url of urls) expect(url).toMatch(/^https:\/\/babna\.tn\/(fr|ar)(\/(modeles|tarifs|confidentialite))?$/);
  });

  it("lets search engines read every page, so that they see the noindex ones", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://babna.tn/sitemap.xml" });
  });

  it("points each page to itself and to its own translation", () => {
    const m = pageMetadata("ar", "/tarifs", ar.seo.pricing, { price: "59" });
    expect(m.alternates).toEqual({
      canonical: "https://babna.tn/ar/tarifs",
      languages: {
        fr: "https://babna.tn/fr/tarifs",
        ar: "https://babna.tn/ar/tarifs",
        "x-default": "https://babna.tn/fr/tarifs",
      },
    });
    expect(m.description).toContain("59");
  });

  it("keeps titles and descriptions short enough for a result", () => {
    for (const t of [fr, ar])
      for (const page of [t.seo.home, t.seo.catalogue, t.seo.pricing, t.seo.privacy]) {
        expect(page.title.length).toBeLessThanOrEqual(60);
        expect(page.description.length).toBeLessThanOrEqual(165);
      }
  });

  it("marks invitations noindex, and not the site's pages", async () => {
    const tag = async (path: string) =>
      (await proxy(new NextRequest(`https://babna.tn${path}`))).headers.get("x-robots-tag");
    expect(await tag("/amira-youssef-7k2?to=Salma")).toBe("noindex, nofollow");
    expect(await tag("/fr")).toBeNull();
    expect(await tag("/ar/tarifs")).toBeNull();
  });
});
