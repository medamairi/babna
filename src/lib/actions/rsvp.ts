"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import type { InvitationContent } from "@/lib/content/schemas";
import { getPlan } from "@/lib/payments/plans";
import { rsvpInput, seatsTaken, type RsvpInput, type RsvpRow } from "@/lib/rsvp";
import { checkRsvpEditKey, clientIp, ipHash, rsvpEditKey, turnstileOk } from "@/lib/rsvp-server";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "./result";

/** New replies allowed per phone (IP) and invitation per hour. Changing a reply does not count. */
const NEW_REPLIES_PER_HOUR = 10;

interface SubmitOptions {
  /** Present when the guest changes the reply they sent earlier from this phone. */
  id?: string;
  key?: string;
  turnstile?: string;
  /** Honeypot: a hidden field people never fill. */
  website?: string;
}

/**
 * Guest RSVP (F-GST-01). Guests have no account: the reply goes through this server action with
 * the service role, only for a live invitation whose RSVP section is on, after the honeypot,
 * Turnstile (when configured), a rate limit and the plan's guest cap.
 */
export async function submitRsvp(
  slug: string,
  input: RsvpInput,
  opts: SubmitOptions = {},
): Promise<ActionResult<{ id: string; key: string }>> {
  const parsed = rsvpInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  // Bots fill every field: pretend it worked and store nothing.
  if (opts.website) return ok({ id: "ok", key: "" });
  // Demo links (/demo-W3) show the whole flow without saving anything.
  if (slug.startsWith("demo-")) return ok({ id: "demo", key: "" });
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return fail("invalid");

  const db = getServiceSupabase();
  if (!db) return fail("not_configured");
  const { data: inv } = await db
    .from("invitations")
    .select("id, plan_key, published_version")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle();
  if (!inv?.published_version) return fail("not_found");
  const { data: version } = await db
    .from("invitation_versions")
    .select("content")
    .eq("invitation_id", inv.id)
    .eq("version", inv.published_version)
    .maybeSingle();
  const content = version?.content as InvitationContent | undefined;
  // A conference with a registration link sends guests to the organiser's site instead of the form.
  if (
    !content ||
    (content.eventType === "conference" && content.registrationUrl) ||
    content.sections?.rsvp === false
  )
    return fail("not_found");

  const ip = clientIp(await headers());
  if (!(await turnstileOk(opts.turnstile, ip))) return fail("verification");

  const r = parsed.data;
  const known = new Set(content.ceremonies.map((c) => c.id));
  const ceremonyIds = r.ceremonyIds.filter((id) => known.has(id));
  const editing = opts.id && z.uuid().safeParse(opts.id).success ? opts.id : undefined;
  if (editing && !(await checkRsvpEditKey(editing, opts.key ?? ""))) return fail("forbidden");

  const hash = await ipHash(ip, inv.id as string);
  if (!editing && hash) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db
      .from("rsvps")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", inv.id)
      .eq("ip_hash", hash)
      .gte("created_at", since);
    if ((count ?? 0) >= NEW_REPLIES_PER_HOUR) return fail("rate_limited");
  }

  // Guest cap of the plan (Essentiel 200, Premium 600, Prestige unlimited).
  const cap = getPlan((inv.plan_key as string) ?? "essentiel")?.guests ?? null;
  if (cap !== null && r.status === "yes") {
    const { data: rows } = await db.from("rsvps").select("id, status, seats").eq("invitation_id", inv.id);
    const taken = seatsTaken((rows ?? []) as Pick<RsvpRow, "id" | "status" | "seats">[], editing);
    if (taken + r.seats > cap) return fail("full");
  }

  const row = {
    name: r.name,
    status: r.status,
    seats: r.seats,
    ceremony_ids: ceremonyIds,
    message: r.message || null,
  };
  if (editing) {
    const { data, error } = await db
      .from("rsvps")
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq("id", editing)
      .eq("invitation_id", inv.id)
      .select("id")
      .maybeSingle();
    if (error) return fail("server", error.message);
    if (data) return ok({ id: editing, key: opts.key! });
    // The host deleted that reply: record it again as a new one.
  }
  const { data, error } = await db
    .from("rsvps")
    .insert({ ...row, invitation_id: inv.id, ip_hash: hash })
    .select("id")
    .single();
  if (error) return fail("server", error.message);
  return ok({ id: data.id as string, key: await rsvpEditKey(data.id as string) });
}

/** Replies of one of the host's invitations (RLS: owners and admins only). */
export async function listRsvps(invitationId: string): Promise<ActionResult<RsvpRow[]>> {
  if (!z.uuid().safeParse(invitationId).success) return fail("invalid");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { data, error } = await supabase
    .from("rsvps")
    .select("id, name, status, seats, ceremony_ids, message, created_at, updated_at")
    .eq("invitation_id", invitationId)
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) return fail("server", error.message);
  return ok(
    data.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      status: r.status as RsvpRow["status"],
      seats: r.seats as number,
      ceremonyIds: (r.ceremony_ids as string[] | null) ?? [],
      message: (r.message as string | null) ?? null,
      createdAt: r.created_at as string,
      updatedAt: (r.updated_at as string | null) ?? (r.created_at as string),
    })),
  );
}

/** The host removes a reply (spam, duplicate). RLS lets only the owner delete. */
export async function deleteRsvp(invitationId: string, rsvpId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(invitationId).success || !z.uuid().safeParse(rsvpId).success) return fail("invalid");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { data, error } = await supabase
    .from("rsvps")
    .delete()
    .eq("id", rsvpId)
    .eq("invitation_id", invitationId)
    .select("id");
  if (error) return fail("server", error.message);
  if (!data?.length) return fail("not_found");
  revalidatePath("/[locale]/compte/invitations/[id]/reponses", "page");
  return ok(undefined);
}
