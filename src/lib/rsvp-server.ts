import "server-only";

/**
 * Server helpers for guest RSVPs: a signed edit key (so a guest can change their own answer
 * from the same phone without an account), a salted IP hash for rate limits, and the optional
 * Cloudflare Turnstile check (free; on when TURNSTILE_SECRET_KEY is set).
 */

const enc = new TextEncoder();

function secret(): string | undefined {
  return process.env.RSVP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || undefined;
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hmac(message: string): Promise<string | undefined> {
  const s = secret();
  if (!s) return undefined;
  const key = await crypto.subtle.importKey("raw", enc.encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

/** Edit key handed to the guest's browser for their reply. */
export async function rsvpEditKey(rsvpId: string): Promise<string> {
  return ((await hmac(`rsvp:${rsvpId}`)) ?? "").slice(0, 32);
}

export async function checkRsvpEditKey(rsvpId: string, key: string): Promise<boolean> {
  const expected = await rsvpEditKey(rsvpId);
  if (!expected || expected.length !== key.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ key.charCodeAt(i);
  return diff === 0;
}

/** The raw IP never reaches the database: only a keyed hash, per invitation. */
export async function ipHash(ip: string, invitationId: string): Promise<string | null> {
  if (!ip) return null;
  return ((await hmac(`ip:${invitationId}:${ip}`)) ?? null)?.slice(0, 32) ?? null;
}

export function clientIp(h: Headers): string {
  return h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
}

/** True when Turnstile is off, or the token is valid. */
export async function turnstileOk(token: string | undefined, ip: string): Promise<boolean> {
  const key = process.env.TURNSTILE_SECRET_KEY;
  if (!key) return true;
  if (!token) return false;
  try {
    const body = new FormData();
    body.append("secret", key);
    body.append("response", token);
    if (ip) body.append("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
