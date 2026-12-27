import { describe, expect, it } from "vitest";
import { babnaContact, contactTarget } from "@/lib/site/contact";

describe("babnaContact", () => {
  it("leaves out links whose setting is missing", () => {
    expect(babnaContact({})).toEqual({ whatsapp: null, messenger: null });
  });

  it("builds wa.me and m.me links", () => {
    expect(babnaContact({ ADMIN_WHATSAPP: "22 123 456", CONTACT_MESSENGER: "babna.tn" })).toEqual({
      whatsapp: "https://wa.me/21622123456",
      messenger: "https://m.me/babna.tn",
    });
  });

  it("accepts a full Facebook or m.me link and refuses anything else", () => {
    expect(babnaContact({ CONTACT_MESSENGER: "https://www.facebook.com/babna.tn/?ref=x" }).messenger).toBe("https://m.me/babna.tn");
    expect(babnaContact({ CONTACT_MESSENGER: "https://m.me/babna" }).messenger).toBe("https://m.me/babna");
    expect(babnaContact({ CONTACT_MESSENGER: "javascript:alert(1)" }).messenger).toBeNull();
  });
});

describe("contactTarget", () => {
  it("opens WhatsApp, else Messenger, else an e-mail", () => {
    expect(contactTarget("Bonjour !", { ADMIN_WHATSAPP: "22 123 456" })).toBe("https://wa.me/21622123456?text=Bonjour%20!");
    expect(contactTarget("Bonjour !", { CONTACT_MESSENGER: "babna.tn" })).toBe("https://m.me/babna.tn");
    expect(contactTarget("Bonjour !", {})).toBe("mailto:contact.babna@gmail.com");
  });
});
