import "server-only";
import { siteUrl } from "@/lib/site/url";

/**
 * "Version vidéo de l'ouverture": the live invitation is filmed by a GitHub Actions job (opening-video.yml), because the
 * site's Cloudflare free plan cannot run a browser that long. The site starts the job, the job calls back
 * /api/opening-video with a key that is only good for its own film.
 */
export const VIDEO_ADDON = "opening_video";
export const VIDEO_BUCKET = "opening-videos";
/** The free storage is 1 GB: a film stays this many days, the customer can have it made again. */
export const VIDEO_DAYS = 30;

const REPO = "medamairi/babna";

/** The option works only where the key that starts the job is set. */
export const videoConfigured = () => Boolean(process.env.GITHUB_VIDEO_TOKEN && process.env.SUPABASE_SERVICE_ROLE_KEY);

export async function videoJobKey(id: string): Promise<string> {
  const enc = new TextEncoder();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(`opening-video:${id}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function checkVideoJobKey(id: string, given: string): Promise<boolean> {
  const expected = await videoJobKey(id);
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

/** Starts the filming job on GitHub. Throws when GitHub refuses. */
export async function startVideoJob(id: string): Promise<void> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/opening-video.yml/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_VIDEO_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "babna",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: "main", inputs: { site: siteUrl(), job: id, key: await videoJobKey(id) } }),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
}
