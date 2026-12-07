import { describe, expect, it } from "vitest";
import { agendaItem, invitationContent, invitationTitle, logoUrl } from "@/lib/content/schemas";
import { newDraft } from "@/lib/invitations/draft";
import { listIssues, maxCeremonies, switchEventType } from "@/lib/invitations/editor-logic";
import { getDemoInvitation } from "@/lib/invitations/demo";

describe("conference and gala invitations", () => {
  it("pro templates start a conference draft without the WhatsApp Mabrouk box", () => {
    const d = newDraft("SG8");
    expect(d.templateCode).toBe("SG8");
    expect(d.content.eventType).toBe("conference");
    expect(d.content.sections.mabrouk).toBe(false);
    expect(d.content.ceremonies[0].kind).toBe("conference");
    expect(maxCeremonies("conference")).toBe(5);
  });

  it("needs an event name and a venue before checkout", () => {
    const issues = listIssues(newDraft("SG9").content);
    expect(issues).toContain("eventName");
    expect(issues).toContain("venue");
  });

  it("demos are valid and titled by the event name, in both languages", () => {
    const demo = getDemoInvitation("demo-agora")!.content;
    expect(invitationContent.safeParse(demo).success).toBe(true);
    expect(invitationTitle(demo, "fr")).toBe("Forum Tunisie Digitale 2027");
    expect(invitationTitle(demo, "ar")).toBe("منتدى تونس الرقمية 2027");
    expect(getDemoInvitation("demo-gala-dore")!.content.ceremonies[0].kind).toBe("gala");
  });

  it("accepts only safe logos and 24-hour agenda times", () => {
    expect(logoUrl.safeParse("data:image/webp;base64,AAAA").success).toBe(true);
    expect(logoUrl.safeParse("https://cdn.example.com/logo.png").success).toBe(true);
    expect(logoUrl.safeParse("data:image/svg+xml;base64,PHN2Zz4=").success).toBe(false);
    expect(logoUrl.safeParse("javascript:alert(1)").success).toBe(false);
    expect(logoUrl.safeParse("http://example.com/logo.png").success).toBe(false);
    expect(agendaItem.safeParse({ id: "a", time: "09:30", title: { fr: "Accueil" } }).success).toBe(true);
    expect(agendaItem.safeParse({ id: "a", time: "9h30", title: { fr: "Accueil" } }).success).toBe(false);
    expect(agendaItem.safeParse({ id: "a", time: "24:00", title: { fr: "Accueil" } }).success).toBe(false);
  });

  it("rejects a registration link that is not http(s)", () => {
    const demo = getDemoInvitation("demo-agora")!.content;
    expect(invitationContent.safeParse({ ...demo, registrationUrl: "javascript:alert(1)" }).success).toBe(false);
  });

  it("switching between a wedding and a conference keeps the shared parts", () => {
    const wedding = getDemoInvitation("demo-champagne")!.content;
    const conf = switchEventType(wedding, "conference");
    expect(conf.eventType).toBe("conference");
    expect(conf.ceremonies).toHaveLength(2);
    expect(conf.sections.mabrouk).toBe(false);
    const back = switchEventType(conf, "wedding");
    expect(back.eventType).toBe("wedding");
  });
});
