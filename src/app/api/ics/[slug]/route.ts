import { invitationTitle } from "@/lib/content/schemas";
import { buildIcs } from "@/lib/ics";
import { isLocale, pickText } from "@/lib/i18n/config";
import { getPublishedInvitation } from "@/lib/invitations/store";

/** Calendar file of an invitation's ceremonies (iPhone, Outlook): /api/ics/<slug>?lang=fr|ar. */
export async function GET(req: Request, ctx: RouteContext<"/api/ics/[slug]">) {
  const { slug } = await ctx.params;
  const inv = await getPublishedInvitation(slug);
  if (!inv) return new Response("Not found", { status: 404 });
  const wanted = new URL(req.url).searchParams.get("lang");
  const locale =
    wanted && isLocale(wanted) && inv.content.languages.includes(wanted) ? wanted : inv.content.languages[0];
  const body = buildIcs({
    slug,
    title: invitationTitle(inv.content, locale),
    ceremonies: inv.content.ceremonies,
    pick: (t) => pickText(t, locale),
    url: new URL(`/${slug}`, req.url).toString(),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.ics"`,
      "Cache-Control": "public, max-age=0, s-maxage=60",
    },
  });
}
