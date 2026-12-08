import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VERSE_CHOICES, weddingContent } from "@/lib/content/schemas";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { defaultOpening } from "@/lib/openings";
import { SIGNATURE_TEMPLATES, illustrationUrl } from "@/lib/templates";
import { BISMILLAH, VERSES, verseReference } from "@/lib/verses";

describe("Signature collection", () => {
  it("ships every flower, seal and thumbnail it uses, and opens with its wax seal", () => {
    expect(SIGNATURE_TEMPLATES.length).toBeGreaterThan(0);
    for (const t of SIGNATURE_TEMPLATES) {
      const sg = t.signature!;
      expect(t.layout).toBe("signature");
      expect(existsSync(`public/signature/seal-${sg.seal}.webp`), t.code).toBe(true);
      for (const piece of Object.values(sg.flora).flat())
        expect(existsSync(`public/signature/flora/${piece.src}.webp`), `${t.code} ${piece.src}`).toBe(true);
      for (const name of [sg.scene, sg.strip].filter(Boolean))
        expect(existsSync(`public/signature/flora/${name}.webp`), `${t.code} ${name}`).toBe(true);
      t.palettes.forEach((_, i) => expect(existsSync(`public${illustrationUrl(t, i)}`), t.code).toBe(true));
      expect(defaultOpening(t)).toBe("seal");
      if (sg.palace)
        for (const f of ["cover.webp", "hall.webp", "opening.mp4"])
          expect(existsSync(`public${sg.palace}/${f}`), `${t.code} ${f}`).toBe(true);
      expect(getDemoInvitation(`demo-${t.slug}`)?.templateCode).toBe(t.code);
    }
  });

  it("keeps the Quran text verbatim and its references in Western digits", () => {
    // Al-Fatiha 1 and Ar-Rum 21 as published in quran-json@3.1.2 (Noble Qur’an Encyclopedia).
    expect(BISMILLAH).toBe("بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ");
    expect(VERSES["rum-21"].text.startsWith("وَمِنۡ ءَايَٰتِهِۦٓ أَنۡ")).toBe(true);
    expect(verseReference("rum-21", "ar")).toBe("سورة الروم · الآية 21");
    expect(verseReference("rum-21", "fr")).toBe("Sourate Ar-Rum · verset 21");
    for (const key of Object.keys(VERSES))
      expect(verseReference(key as keyof typeof VERSES, "ar")).not.toMatch(/[٠-٩]/);
  });

  it("accepts a verse choice and both families on a wedding", () => {
    const demo = getDemoInvitation("demo-roses-blanches")!.content;
    for (const verse of VERSE_CHOICES) expect(weddingContent.safeParse({ ...demo, verse }).success).toBe(true);
    expect(weddingContent.safeParse({ ...demo, verse: "unknown" }).success).toBe(false);
  });
});
