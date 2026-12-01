import "server-only";
import type { InvitationContent } from "@/lib/content/schemas";
import { getServiceSupabase } from "@/lib/supabase/server";
import { DEFAULT_TEMPLATE_CODE } from "@/lib/templates";
import { getDemoInvitation, type PublishedInvitation } from "./demo";

/**
 * Reads the published version of an invitation: the latest `invitation_versions` row of a live
 * invitation (never `content_draft`). Demo invitations are served from code.
 */
export async function getPublishedInvitation(slug: string): Promise<PublishedInvitation | undefined> {
  const demo = getDemoInvitation(slug);
  if (demo) return demo;
  const db = getServiceSupabase();
  if (!db || !/^[a-z0-9-]{3,48}$/.test(slug)) return undefined;
  const { data: inv } = await db
    .from("invitations")
    .select("id, slug, plan_key, published_version, status")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle();
  if (!inv || !inv.published_version) return undefined;
  const { data: v } = await db
    .from("invitation_versions")
    .select("version, content, theme")
    .eq("invitation_id", inv.id)
    .eq("version", inv.published_version)
    .maybeSingle();
  if (!v) return undefined;
  const theme = (v.theme ?? {}) as { templateCode?: string; paletteIndex?: number };
  return {
    slug: inv.slug as string,
    templateCode: theme.templateCode ?? DEFAULT_TEMPLATE_CODE,
    paletteIndex: theme.paletteIndex ?? 0,
    plan: (inv.plan_key as PublishedInvitation["plan"]) ?? "essentiel",
    status: "live",
    version: v.version as number,
    content: v.content as InvitationContent,
  };
}

export async function getPublishedVersion(slug: string): Promise<number | undefined> {
  if (getDemoInvitation(slug)) return getDemoInvitation(slug)!.version;
  const db = getServiceSupabase();
  if (!db) return undefined;
  const { data } = await db.from("invitations").select("published_version").eq("slug", slug).eq("status", "live").maybeSingle();
  return (data?.published_version as number) || undefined;
}
