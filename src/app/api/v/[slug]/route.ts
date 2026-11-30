import { getPublishedVersion } from "@/lib/invitations/store";

/**
 * Tiny version endpoint polled by open invitation pages every 10 s (NF-05). Cached at the
 * edge for 5 s and purged on publish, so 2,000 open phones cost almost nothing.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/v/[slug]">) {
  const { slug } = await ctx.params;
  const v = await getPublishedVersion(slug);
  if (v === undefined) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(
    { v },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=5" } },
  );
}
