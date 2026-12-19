import { normalisePhone } from "@/lib/whatsapp";

/**
 * Where customers can write to Babna outside the site, read from the server settings at request
 * time: ADMIN_WHATSAPP (Babna's phone number) and CONTACT_MESSENGER (the Facebook page name or its
 * m.me link). A link is left out until its setting exists.
 */
export function babnaContact(env: Record<string, string | undefined> = process.env) {
  const phone = env.ADMIN_WHATSAPP?.trim();
  const page = env.CONTACT_MESSENGER?.trim();
  return {
    whatsapp: phone ? `https://wa.me/${normalisePhone(phone)}` : null,
    messenger: page ? messengerLink(page) : null,
  };
}

function messengerLink(page: string): string | null {
  const name = page.replace(/^https?:\/\/(www\.)?(m\.me|facebook\.com|fb\.com)\//i, "").replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9.\-]{2,80}$/.test(name) ? `https://m.me/${name}` : null;
}
