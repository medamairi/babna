import { describe, expect, it } from "vitest";
import { ENTRANCE_KIND, entranceFiles, entranceFor } from "@/lib/entrances";
import { defaultOpening } from "@/lib/openings";
import { getTemplate } from "@/lib/templates";

const LAUNCH = ["W1", "W2", "W3", "W4", "J1", "J2", "J7", "P1", "P2", "C1", "C2", "C3"];

describe("cinematic entrances", () => {
  it("has a model and a cover for every launch template and palette", () => {
    for (const code of LAUNCH) {
      for (const i of [0, 1, 2]) {
        expect(entranceFiles(code, i)).toEqual({
          model: `/models/entrance/${code}-${i + 1}.glb`,
          cover: `/models/entrance/${code}-${i + 1}.webp`,
          kind: ENTRANCE_KIND[code],
        });
      }
    }
    expect(entranceFiles("W5", 0)).toBeUndefined();
    expect(entranceFiles("W1", 3)).toBeUndefined();
  });

  it("plays for its matching opening on every plan, and for Prestige in place of the template's own opening", () => {
    const j1 = getTemplate("J1")!; // envelope entrance, own opening is not the envelope
    const own = defaultOpening(j1);
    expect(ENTRANCE_KIND.J1).toBe("envelope");
    expect(own).not.toBe("envelope");
    expect(entranceFor(j1, 0, "envelope", "essentiel")?.kind).toBe("envelope");
    expect(entranceFor(j1, 0, "door", "essentiel")).toBeUndefined();
    expect(entranceFor(j1, 0, own, "prestige")).toBeDefined();
    expect(entranceFor(j1, 0, own, "premium")).toBeUndefined();
    // A host who picked another opening keeps it.
    expect(entranceFor(j1, 0, "veil", "prestige")).toBeUndefined();
    // Conference glass doors stand for the door opening.
    expect(entranceFor(getTemplate("C1")!, 1, "door", "premium")?.kind).toBe("sliding");
  });

  it("varies the entrance across the launch templates", () => {
    expect(new Set(LAUNCH.map((c) => ENTRANCE_KIND[c]))).toEqual(new Set(["door", "sliding", "curtain", "envelope"]));
  });
});
