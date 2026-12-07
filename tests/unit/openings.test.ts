import { describe, expect, it } from "vitest";
import { invitationContent } from "@/lib/content/schemas";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { defaultOpening, has3D, isOpeningKey, monogramOf, OPENING_KEYS, resolveOpening } from "@/lib/openings";
import { ALL_TEMPLATES } from "@/lib/templates";
import fr from "@/messages/fr.json";
import ar from "@/messages/ar.json";

describe("opening library", () => {
  it("gives every template a valid default opening", () => {
    for (const t of ALL_TEMPLATES) expect(OPENING_KEYS).toContain(defaultOpening(t));
  });

  it("keeps the door as one option among many, not the default everywhere", () => {
    const doors = ALL_TEMPLATES.filter((t) => defaultOpening(t) === "door").length;
    expect(doors).toBeGreaterThan(0);
    expect(doors).toBeLessThan(ALL_TEMPLATES.length / 4);
    // Every opening is the default of at least one template.
    for (const key of OPENING_KEYS) expect(ALL_TEMPLATES.some((t) => defaultOpening(t) === key)).toBe(true);
  });

  it("uses the host's choice, else the template default", () => {
    const lagune = ALL_TEMPLATES.find((t) => t.code === "J1")!;
    expect(resolveOpening(lagune, undefined)).toBe("wave");
    expect(resolveOpening(lagune, "envelope")).toBe("envelope");
    expect(resolveOpening(lagune, "fireworks")).toBe("wave");
  });

  it("only the door has a 3D version", () => {
    expect(OPENING_KEYS.filter(has3D)).toEqual(["door"]);
    expect(isOpeningKey("grid")).toBe(true);
    expect(isOpeningKey("nope")).toBe(false);
  });

  it("builds monograms in Latin and Arabic", () => {
    expect(monogramOf(["amira", "Youssef"])).toBe("A & Y");
    expect(monogramOf(["أميرة", "يوسف"])).toBe("أ & ي");
    expect(monogramOf(["Lina"])).toBe("L");
    expect(monogramOf(["", " "])).toBe("");
  });

  it("stores the choice in the content and rejects unknown openings", () => {
    const base = getDemoInvitation("demo-lagune")!.content;
    expect(invitationContent.safeParse({ ...base, opening: "jasmine" }).success).toBe(true);
    expect(invitationContent.safeParse({ ...base, opening: "fireworks" }).success).toBe(false);
    expect(invitationContent.safeParse(base).success).toBe(true);
  });

  it("names and describes every opening in French and Arabic", () => {
    for (const key of OPENING_KEYS) {
      expect(fr.editor.opening.names[key]).toBeTruthy();
      expect(ar.editor.opening.names[key]).toBeTruthy();
      expect(fr.editor.opening.descriptions[key]).toBeTruthy();
      expect(ar.editor.opening.descriptions[key]).toBeTruthy();
    }
  });
});
