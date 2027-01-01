"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { invitationContent, invitationTitle, type InvitationContent } from "@/lib/content/schemas";
import { changeSummary } from "@/lib/invitations/change-summary";
import { publishKey } from "@/lib/invitations/publish-key";
import { knownAddons, type AddonKey } from "@/lib/payments/plans";
import { autoSlug } from "@/lib/slug";
import { getSupabase } from "@/lib/supabase/server";
import { DEFAULT_TEMPLATE_CODE, getTemplate } from "@/lib/templates";
import type { EditorDraft } from "@/lib/invitations/draft";
import { VIDEO_ADDON } from "@/lib/video/opening-video";
import { fail, ok, type ActionResult } from "./result";

export interface InvitationSummary {
  id: string;
  slug: string;
  status: "draft" | "awaiting_payment" | "live" | "archived";
  templateCode: string;
  title: string;
  updatedAt: string;
  /** The paid film of the opening. */
  hasVideo: boolean;
}

const MAX_DRAFT_BYTES = 200_000;

/** A draft may be incomplete, but it must be the right shape and size. */
const draftShape = z.object({
  templateCode: z.string().refine((c) => Boolean(getTemplate(c))),
  paletteIndex: z.number().int().min(0).max(2),
  content: z.object({ eventType: z.enum(["wedding", "engagement", "birthday", "conference"]) }).passthrough(),
});

function checkDraft(draft: EditorDraft) {
  const parsed = draftShape.safeParse(draft);
  if (!parsed.success || JSON.stringify(draft).length > MAX_DRAFT_BYTES) return null;
  return draft;
}

function titleOf(content: InvitationContent) {
  try {
    return invitationTitle(content, "fr") || invitationTitle(content, "ar");
  } catch {
    return "";
  }
}

type Supa = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;
type Authed = { ok: false; error: ActionResult<never> } | { ok: true; supabase: Supa; user: { id: string } };

/*
 * Everything here is the customer area ("Mon espace"): each query filters on `owner_id`. Row-level security
 * alone is not enough, because it lets an admin account read and change every customer's invitation.
 */
async function authed(): Promise<Authed> {
  const supabase = await getSupabase();
  if (!supabase) return { ok: false, error: fail("not_configured") };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: fail("unauthenticated") };
  return { ok: true, supabase, user: data.user };
}

export async function createInvitation(draft: EditorDraft): Promise<ActionResult<{ id: string }>> {
  if (!checkDraft(draft)) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const names = titleOf(draft.content);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await a.supabase
      .from("invitations")
      .insert({
        owner_id: a.user.id,
        event_type_key: draft.content.eventType,
        template_code: draft.templateCode,
        palette_index: draft.paletteIndex,
        slug: autoSlug(names),
        content_draft: draft.content,
        languages: draft.content.languages,
        host_whatsapp: draft.content.hostWhatsapp ?? null,
      })
      .select("id")
      .single();
    if (!error) {
      revalidatePath("/[locale]/compte", "layout");
      return ok({ id: data.id as string });
    }
    if (error.code !== "23505") return fail("server", error.message); // retry only on slug collision
  }
  return fail("server", "slug");
}

export async function saveDraft(id: string, draft: EditorDraft): Promise<ActionResult<{ complete: boolean }>> {
  if (!z.uuid().safeParse(id).success || !checkDraft(draft)) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { error, count } = await a.supabase
    .from("invitations")
    .update(
      {
        template_code: draft.templateCode,
        palette_index: draft.paletteIndex,
        content_draft: draft.content,
        languages: draft.content.languages,
        host_whatsapp: draft.content.hostWhatsapp ?? null,
      },
      { count: "exact" },
    )
    .eq("id", id)
    .eq("owner_id", a.user.id);
  if (error) return fail("server", error.message);
  if (!count) return fail("not_found");
  return ok({ complete: invitationContent.safeParse(draft.content).success });
}

export async function listMyInvitations(): Promise<ActionResult<InvitationSummary[]>> {
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("invitations")
    .select("id, slug, status, template_code, content_draft, updated_at, addon_keys")
    .eq("owner_id", a.user.id)
    .order("updated_at", { ascending: false });
  if (error) return fail("server", error.message);
  return ok(
    data.map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      status: r.status as InvitationSummary["status"],
      templateCode: (r.template_code as string) ?? DEFAULT_TEMPLATE_CODE,
      title: titleOf(r.content_draft as InvitationContent),
      updatedAt: r.updated_at as string,
      hasVideo: ((r.addon_keys as string[] | null) ?? []).includes(VIDEO_ADDON),
    })),
  );
}

/** Where the host's invitation stands, for the editor's "Get my link" / "Publish changes" bar. */
export interface PublishState {
  status: InvitationSummary["status"];
  slug: string;
  /** Paid options this invitation already has. */
  addons: AddonKey[];
  /** `publishKey` of what guests see now; null until the first publication. */
  publishedKey: string | null;
}

export async function getMyInvitation(
  id: string,
): Promise<ActionResult<EditorDraft & { id: string; slug: string; publish: PublishState }>> {
  if (!z.uuid().safeParse(id).success) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("invitations")
    .select("*") // stays readable while the database still misses a new column
    .eq("id", id)
    .eq("owner_id", a.user.id)
    .maybeSingle();
  if (error) return fail("server", error.message);
  if (!data) return fail("not_found");
  let publishedKey: string | null = null;
  if (data.published_version) {
    const { data: v } = await a.supabase
      .from("invitation_versions")
      .select("content, theme")
      .eq("invitation_id", id)
      .eq("version", data.published_version)
      .maybeSingle();
    const theme = (v?.theme ?? {}) as { templateCode?: string; paletteIndex?: number };
    if (v)
      publishedKey = publishKey({
        templateCode: theme.templateCode ?? DEFAULT_TEMPLATE_CODE,
        paletteIndex: theme.paletteIndex ?? 0,
        content: v.content as InvitationContent,
      });
  }
  return ok({
    publish: {
      status: data.status as InvitationSummary["status"],
      slug: data.slug as string,
      addons: knownAddons(data.addon_keys as string[] | null),
      publishedKey,
    },
    id: data.id as string,
    slug: data.slug as string,
    templateCode: (data.template_code as string) ?? DEFAULT_TEMPLATE_CODE,
    paletteIndex: data.palette_index as number,
    content: data.content_draft as InvitationContent,
    updatedAt: data.updated_at as string,
  });
}

/**
 * "Publish changes" (spec section 8): saves the draft, then makes it the version guests see.
 * Only for live invitations; the content must be complete. Open guest pages notice the new
 * version through /api/v/<slug> within 10 seconds and show the "Updated" banner.
 */
export async function publishChanges(id: string, draft: EditorDraft): Promise<ActionResult<{ version: number }>> {
  if (!z.uuid().safeParse(id).success || !checkDraft(draft)) return fail("invalid");
  if (!invitationContent.safeParse(draft.content).success) return fail("incomplete");
  const saved = await saveDraft(id, draft);
  if (!saved.ok) return saved;
  const a = await authed();
  if (!a.ok) return a.error;
  const { data: inv } = await a.supabase
    .from("invitations")
    .select("slug, published_version")
    .eq("id", id)
    .eq("owner_id", a.user.id)
    .maybeSingle();
  if (!inv) return fail("not_found");
  let summary: ReturnType<typeof changeSummary> = [];
  if (inv.published_version) {
    const { data: prev } = await a.supabase
      .from("invitation_versions")
      .select("content")
      .eq("invitation_id", id)
      .eq("version", inv.published_version)
      .maybeSingle();
    try {
      if (prev) summary = changeSummary(prev.content as InvitationContent, draft.content);
    } catch {
      summary = [];
    }
  }
  const { data, error } = await a.supabase.rpc("publish_invitation", { p_invitation: id, p_summary: summary });
  if (error) {
    const known = (["not_live", "plan_limit", "not_found"] as const).find((k) => error.message.includes(k));
    return known ? fail(known) : fail("server", error.message);
  }
  revalidatePath(`/i/${inv.slug as string}`);
  revalidatePath("/[locale]/compte", "layout");
  return ok({ version: data as number });
}

export interface InvitationMeta {
  id: string;
  slug: string;
  status: InvitationSummary["status"];
  /** Paid options this invitation already has. */
  addons: AddonKey[];
  title: string;
  templateCode: string;
  paletteIndex: number;
  draft: InvitationContent;
  /** Content of the published version (what guests see), when live. */
  published: InvitationContent | null;
  /** Unpaid or in-review order for this invitation, if any. */
  openOrder: { reference: string; status: string } | null;
}

/** Everything the checkout and card pages need about one of the host's invitations. */
export async function getMyInvitationMeta(id: string): Promise<ActionResult<InvitationMeta>> {
  if (!z.uuid().safeParse(id).success) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("invitations")
    .select("*") // stays readable while the database still misses a new column
    .eq("id", id)
    .eq("owner_id", a.user.id)
    .maybeSingle();
  if (error) return fail("server", error.message);
  if (!data) return fail("not_found");
  const [version, order] = await Promise.all([
    data.published_version
      ? a.supabase
          .from("invitation_versions")
          .select("content, theme")
          .eq("invitation_id", id)
          .eq("version", data.published_version)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    a.supabase
      .from("orders")
      .select("reference, status")
      .eq("invitation_id", id)
      .in("status", ["pending", "awaiting_confirmation", "rejected"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const theme = (version.data?.theme ?? {}) as { templateCode?: string; paletteIndex?: number };
  const draft = data.content_draft as InvitationContent;
  return ok({
    id: data.id as string,
    slug: data.slug as string,
    status: data.status as InvitationSummary["status"],
    addons: knownAddons(data.addon_keys as string[] | null),
    title: titleOf(draft),
    templateCode: theme.templateCode ?? (data.template_code as string) ?? DEFAULT_TEMPLATE_CODE,
    paletteIndex: theme.paletteIndex ?? (data.palette_index as number) ?? 0,
    draft,
    published: (version.data?.content as InvitationContent) ?? null,
    openOrder: order.data ? { reference: order.data.reference as string, status: order.data.status as string } : null,
  });
}
