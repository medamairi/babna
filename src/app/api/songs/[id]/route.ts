import { getCloudflareContext } from "@opennextjs/cloudflare";
import { findTrack } from "@/lib/songs";

/**
 * A suggested song, in pieces. iPhones ask for a song by byte ranges and may refuse one that cannot be given so, and
 * Cloudflare's static assets always answer with the whole file, so this small route cuts it.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/songs/[id]">) {
  const track = findTrack((await ctx.params).id);
  if (!track) return new Response(null, { status: 404 });
  const file = new URL(`/songs/${track.id}.mp3`, req.url);
  const res = await assets(file);
  if (!res.ok) return new Response(null, { status: 404 });
  const body = await res.arrayBuffer();
  const size = body.byteLength;
  const headers: Record<string, string> = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=604800",
  };
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "") ?? [];
  if (!from && !to) return new Response(body, { headers });
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}

/** From the Worker's own files; `next start` and `next dev` have no such binding and serve /public themselves. */
async function assets(file: URL): Promise<Response> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const own = (env as { ASSETS?: { fetch(url: URL): Promise<Response> } }).ASSETS;
    if (own) return await own.fetch(file);
  } catch {
    // not on Cloudflare
  }
  return fetch(file);
}
