"use server";

import { z } from "zod";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
import { startVideoJob, VIDEO_ADDON, VIDEO_BUCKET, VIDEO_DAYS, videoConfigured } from "@/lib/video/opening-video";
import { fail, ok, type ActionError, type ActionResult } from "./result";

export interface OpeningVideo {
  id: string;
  lang: "fr" | "ar";
  status: "queued" | "rendering" | "ready" | "failed";
  /** The invitation was changed after this film. */
  outdated: boolean;
  /** Short-lived links, when ready: to watch, and to save as a file. */
  url: string | null;
  downloadUrl: string | null;
}

export interface VideoPage {
  slug: string;
  languages: ("fr" | "ar")[];
  live: boolean;
  /** The customer has bought the option. */
  paid: boolean;
  /** The machine that films is set up on this site. */
  available: boolean;
  video: OpeningVideo | null;
}

/** The customer's film page: only for the owner (row-level security would also let an admin in). */
export async function getOpeningVideo(invitationId: string): Promise<ActionResult<VideoPage>> {
  if (!z.uuid().safeParse(invitationId).success) return fail("invalid");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { data: inv, error } = await supabase
    .from("invitations")
    .select("slug, status, addon_keys, published_version, content_draft")
    .eq("id", invitationId)
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (error) return fail("server", error.message);
  if (!inv) return fail("not_found");
  const { data: row, error: videoError } = await supabase
    .from("opening_videos")
    .select("id, lang, version, status, storage_key, created_at")
    .eq("invitation_id", invitationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (videoError) return fail("server", videoError.message);

  let video: OpeningVideo | null = null;
  const age = row ? Date.now() - new Date(row.created_at as string).getTime() : 0;
  if (row && age < VIDEO_DAYS * 86_400_000) {
    const working = row.status === "queued" || row.status === "rendering";
    const files = getServiceSupabase()?.storage.from(VIDEO_BUCKET);
    const key = row.status === "ready" ? (row.storage_key as string) : null;
    const [view, save] =
      key && files
        ? await Promise.all([
            files.createSignedUrl(key, 3600),
            files.createSignedUrl(key, 3600, { download: `babna-${inv.slug}.mp4` }),
          ])
        : [null, null];
    video = {
      id: row.id as string,
      lang: row.lang as "fr" | "ar",
      // the same 30 minutes as request_opening_video: the job will not come back
      status: working && age > 30 * 60_000 ? "failed" : (row.status as OpeningVideo["status"]),
      outdated: (row.version as number) !== (inv.published_version as number),
      url: view?.data?.signedUrl ?? null,
      downloadUrl: save?.data?.signedUrl ?? null,
    };
    // the file was cleaned up: offer to make it again
    if (video.status === "ready" && !video.url) video = null;
  }
  const languages = ((inv.content_draft as { languages?: ("fr" | "ar")[] } | null)?.languages ?? ["fr"]).filter(
    (l) => l === "fr" || l === "ar",
  );
  return ok({
    slug: inv.slug as string,
    languages,
    live: inv.status === "live",
    paid: ((inv.addon_keys as string[] | null) ?? []).includes(VIDEO_ADDON),
    available: videoConfigured(),
    video,
  });
}

const KNOWN: ActionError[] = ["not_live", "not_paid", "in_progress", "rate_limited", "not_found"];

/** The customer asks for the film (or for a new one after changing the invitation). */
export async function requestOpeningVideo(input: { invitationId: string; lang: "fr" | "ar" }): Promise<ActionResult> {
  const parsed = z.object({ invitationId: z.uuid(), lang: z.enum(["fr", "ar"]) }).safeParse(input);
  if (!parsed.success) return fail("invalid");
  const page = await getOpeningVideo(parsed.data.invitationId); // checks that the invitation is the customer's own
  if (!page.ok) return page;
  const service = getServiceSupabase();
  if (!service || !page.data.available) return fail("not_configured");
  const { data, error } = await service
    .rpc("request_opening_video", { p_invitation: parsed.data.invitationId, p_lang: parsed.data.lang })
    .single();
  if (error) {
    const hit = KNOWN.find((k) => error.message.includes(k));
    return hit ? fail(hit) : fail("server", error.message);
  }
  const { id } = data as { id: string };
  try {
    await startVideoJob(id);
  } catch (e) {
    console.error("[opening-video]", e);
    await service
      .from("opening_videos")
      .update({ status: "failed", error: String(e).slice(0, 500), finished_at: new Date().toISOString() })
      .eq("id", id);
    return fail("server");
  }
  return ok(undefined);
}
