import { getMyInvitationMeta } from "@/lib/actions/invitations";
import { listRsvps } from "@/lib/actions/rsvp";
import { isLocale, pickText } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { csvDate, rsvpCsv } from "@/lib/rsvp";

/** RSVP export for Excel or Google Sheets (F-GST-02). Premium and Prestige, as on the pricing page. */
export async function GET(_req: Request, ctx: RouteContext<"/[locale]/compte/invitations/[id]/reponses/export">) {
  const { locale, id } = await ctx.params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  const meta = await getMyInvitationMeta(id);
  if (!meta.ok) return new Response(meta.error, { status: meta.error === "unauthenticated" ? 401 : 404 });
  if (meta.data.planKey !== "premium" && meta.data.planKey !== "prestige") {
    return new Response("plan_limit", { status: 403 });
  }
  const list = await listRsvps(id);
  if (!list.ok) return new Response(list.error, { status: 500 });
  const t = (await getDictionary(locale)).rsvps;
  const content = meta.data.published ?? meta.data.draft;
  const names = new Map((content.ceremonies ?? []).map((c) => [c.id, pickText(c.title, locale)]));
  const csv = rsvpCsv(
    [t.name, t.answer, t.seats, t.ceremonies, t.message, t.date],
    list.data.map((r) => [
      r.name,
      t.status[r.status],
      r.seats,
      r.status === "yes"
        ? r.ceremonyIds.length
          ? r.ceremonyIds.map((c) => names.get(c) ?? c).join(", ")
          : t.allCeremonies
        : "",
      r.message ?? "",
      csvDate(r.updatedAt),
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="babna-reponses-${meta.data.slug}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
