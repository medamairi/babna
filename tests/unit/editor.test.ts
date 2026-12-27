import { describe, expect, it } from "vitest";
import { listIssues, switchEventType } from "@/lib/invitations/editor-logic";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { newContent } from "@/lib/invitations/draft";

describe("editor logic", () => {
  it("lists what blocks checkout in plain terms", () => {
    expect(listIssues(getDemoInvitation("demo-lagune")!.content)).toEqual([]);
    expect(listIssues(newContent("wedding")).sort()).toEqual(["names", "venue"]);
    const c = structuredClone(getDemoInvitation("demo-lagune")!.content) as Record<string, unknown>;
    c.song = { kind: "link", url: "https://youtu.be/abc", startAt: 0, rightsConfirmed: false };
    c.hostWhatsapp = "abc";
    expect(listIssues(c as never).sort()).toEqual(["phone", "song"]);
  });
  it("keeps names and ceremonies when switching event type", () => {
    const wedding = getDemoInvitation("demo-lagune")!.content;
    const birthday = switchEventType(wedding, "birthday");
    expect(birthday.eventType).toBe("birthday");
    if (birthday.eventType !== "birthday") throw new Error();
    expect(birthday.celebrant).toEqual({ fr: "Amira", ar: "أميرة" });
    expect(birthday.ceremonies).toHaveLength(2);
    const back = switchEventType(birthday, "engagement");
    if (back.eventType !== "engagement") throw new Error();
    expect(back.partnerA.fr).toBe("Amira");
    expect(back.message).toEqual(wedding.message);
  });
  it("keeps the families, the verse and the host's own words between a wedding and an engagement", () => {
    const wedding = {
      ...getDemoInvitation("demo-roses-blanches")!.content,
      verse: "naba-8",
      notice: { fr: "Parking" },
      dressCode: { fr: "Soirée" },
      gifts: { fr: "Urne" },
    } as never;
    expect(switchEventType(wedding, "engagement")).toMatchObject({
      familyA: { fr: "Ben Salah" },
      familyB: { fr: "Trabelsi" },
      verse: "naba-8",
      notice: { fr: "Parking" },
      dressCode: { fr: "Soirée" },
      gifts: { fr: "Urne" },
    });
  });
});
