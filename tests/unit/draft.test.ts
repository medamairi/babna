import { describe, expect, it } from "vitest";
import { invitationContent } from "@/lib/content/schemas";
import { isDefaultStart, isoToLocalInput, localInputToIso, newCeremony, newContent, newDraft } from "@/lib/invitations/draft";

describe("editor drafts", () => {
  it("converts datetime-local values in the ceremony's time zone", () => {
    expect(localInputToIso("2027-07-10T21:00", "Africa/Tunis")).toBe("2027-07-10T21:00:00+01:00");
    expect(localInputToIso("2027-07-10T21:00", "Europe/Paris")).toBe("2027-07-10T21:00:00+02:00");
    expect(localInputToIso("2027-01-10T21:00", "Europe/Paris")).toBe("2027-01-10T21:00:00+01:00");
    expect(isoToLocalInput("2027-07-10T21:00:00+01:00", "Africa/Tunis")).toBe("2027-07-10T21:00");
    expect(isoToLocalInput("2027-07-10T20:00:00Z", "Europe/Paris")).toBe("2027-07-10T22:00");
  });
  it("starts with the template's first event type", () => {
    expect(newDraft("SG6").content.eventType).toBe("birthday");
    expect(newDraft("SG1").content.eventType).toBe("wedding");
    expect(newDraft("SG1", "engagement").content.eventType).toBe("engagement");
    expect(newDraft("SG6", "wedding").content.eventType).toBe("birthday");
  });
  it("maps retired v2 codes and unknown codes to the default template", () => {
    expect(newDraft("S1").templateCode).toBe("SG1");
    expect(newDraft("W2").templateCode).toBe("SG1");
    expect(newDraft("F2").content.eventType).toBe("birthday");
    expect(newDraft("nope").templateCode).toBe("SG1");
  });
  it("a new draft is incomplete until names and venue are filled in", () => {
    const c = newContent("wedding");
    expect(invitationContent.safeParse(c).success).toBe(false);
    if (c.eventType !== "wedding") throw new Error();
    c.partnerA = { fr: "Amira" };
    c.partnerB = { ar: "يوسف" };
    c.ceremonies[0].venueName = "Salle Les Jasmins";
    expect(invitationContent.safeParse(c).success).toBe(true);
  });
});

describe("isDefaultStart", () => {
  it("flags the placeholder date of a new ceremony and not a date the host picked", () => {
    expect(isDefaultStart(newCeremony("party").startsAt, "Africa/Tunis")).toBe(true);
    expect(isDefaultStart("2027-07-10T21:00:00+01:00", "Africa/Tunis")).toBe(false);
  });
});
