import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { contactTarget } from "@/lib/site/contact";

/** The site's WhatsApp button: opens a chat with Babna, on the number set on the server at the time of the tap. */
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang") ?? "";
  const t = await getDictionary(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return new Response(null, {
    status: 302,
    headers: { Location: contactTarget(t.nav.whatsappText), "Cache-Control": "no-store" },
  });
}
