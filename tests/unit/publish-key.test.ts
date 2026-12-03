import { describe, expect, it } from "vitest";
import type { InvitationContent } from "@/lib/content/schemas";
import { publishKey } from "@/lib/invitations/publish-key";

const content = (c: unknown) => c as InvitationContent;

describe("publishKey", () => {
  it("ignores key order, as Postgres jsonb reorders keys", () => {
    const a = publishKey({ templateCode: "W1", paletteIndex: 0, content: content({ eventType: "wedding", languages: ["fr"], x: { b: 1, a: 2 } }) });
    const b = publishKey({ templateCode: "W1", paletteIndex: 0, content: content({ x: { a: 2, b: 1 }, languages: ["fr"], eventType: "wedding" }) });
    expect(a).toBe(b);
  });
  it("changes with the content, the template or the palette", () => {
    const base = { templateCode: "W1", paletteIndex: 0, content: content({ eventType: "wedding" }) };
    const k = publishKey(base);
    expect(publishKey({ ...base, paletteIndex: 1 })).not.toBe(k);
    expect(publishKey({ ...base, templateCode: "W2" })).not.toBe(k);
    expect(publishKey({ ...base, content: content({ eventType: "engagement" }) })).not.toBe(k);
  });
});
