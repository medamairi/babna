import { getCloudflareContext } from "@opennextjs/cloudflare";
import { findTrack } from "@/lib/songs";

/**
 * A suggested song, in pieces. iPhones ask for a song by byte ranges and may refuse one that cannot be given so, and
 * Cloudflare's static assets always answer with the whole file, so this small route cuts it.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/songs/[id]">) {
  const track = findTrack((await ctx.params).id);
  if (!track) return new Response(null, { status: 404 });
  const body = await readSong(track.id, req.url);
  if (!body) return new Response(null, { status: 404 });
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

/**
 * From the Worker's own files; `next start` and `next dev` only imitate it, without the files: there they are on
 * the disk.
 */
async function readSong(id: string, origin: string): Promise<ArrayBuffer | null> {
  const res = await workerFiles()?.fetch(new URL(`/songs/${id}.mp3`, origin));
  if (res?.ok) return res.arrayBuffer();
  const { readFile } = await import("node:fs/promises");
  const file = await readFile(`${process.cwd()}/public/songs/${id}.mp3`).catch(() => null);
  return file && new Uint8Array(file).buffer;
}

function workerFiles() {
  try {
    return (getCloudflareContext().env as { ASSETS?: { fetch(url: URL): Promise<Response> } }).ASSETS;
  } catch {
    return undefined; // not on Cloudflare
  }
}
