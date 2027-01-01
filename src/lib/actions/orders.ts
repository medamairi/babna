"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { invitationTitle, type InvitationContent } from "@/lib/content/schemas";
import { emailProvider } from "@/lib/email/provider";
import { manualProviderFromEnv } from "@/lib/payments/manual";
import { ADDONS, PLAN, knownAddons, type AddonKey, type PromoPreview } from "@/lib/payments/plans";
import { PROOF_MAX_BYTES, sniffProof } from "@/lib/payments/proof";
import type { ManualMethod, OrderStatus } from "@/lib/payments/types";
import { checkSlug } from "@/lib/slug";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
import { fail, ok, type ActionError, type ActionResult } from "./result";

type Supa = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;
type Authed = { ok: false; error: ActionResult<never> } | { ok: true; supabase: Supa; user: { id: string; email?: string } };

async function authed(): Promise<Authed> {
  const supabase = await getSupabase();
  if (!supabase) return { ok: false, error: fail("not_configured") };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: fail("unauthenticated") };
  return { ok: true, supabase, user: data.user };
}

/** Admins only: checks the role in `profiles` (the SQL functions check it again). */
async function adminAuthed(): Promise<Authed> {
  const a = await authed();
  if (!a.ok) return a;
  const { data } = await a.supabase.from("profiles").select("role").eq("user_id", a.user.id).maybeSingle();
  if (data?.role !== "admin") return { ok: false, error: fail("forbidden") };
  return a;
}

export async function isAdmin(): Promise<boolean> {
  return (await adminAuthed()).ok;
}

const KNOWN: ActionError[] = [
  "invalid_promo",
  "in_review",
  "already_owned",
  "nothing_to_buy",
  "invalid_option",
  "invalid_slug",
  "slug_taken",
  "proof_required",
  "invalid_status",
  "empty_message",
  "forbidden",
  "not_found",
];
function fromDb(message: string): ActionResult<never> {
  const hit = KNOWN.find((k) => message.includes(k));
  return hit ? fail(hit) : fail("server", message);
}

export interface OrderView {
  id: string;
  reference: string;
  status: OrderStatus;
  kind: "purchase" | "upgrade";
  /** Paid options bought with this order. */
  addons: AddonKey[];
  /** Link asked for with the option "Nom de lien personnalisé" (the one given, once paid). */
  requestedSlug: string | null;
  amount: number;
  listPrice: number;
  discount: number;
  adminNote: string | null;
  createdAt: string;
  paidAt: string | null;
  proofUploadedAt: string | null;
  /** A message from Babna arrived after the customer last opened the order. */
  unread: boolean;
  invitation: { id: string; slug: string; title: string; status: string };
}

// "*" and not a column list: orders stay readable while the database still misses a new column.
const ORDER_FIELDS =
  "*, order_messages ( sender, event, created_at ), invitations ( id, slug, status, content_draft )";

type OrderRow = Record<string, unknown> & {
  invitations: Record<string, unknown> | null;
  order_messages?: { sender: string; event: string | null; created_at: string }[] | null;
};

/** Newest first. The "created" line opens every chat and never counts as news. */
function newsOf(r: OrderRow) {
  return [...(r.order_messages ?? [])]
    .filter((m) => m.event !== "created")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function titleOf(content: unknown) {
  try {
    const c = content as InvitationContent;
    return invitationTitle(c, "fr") || invitationTitle(c, "ar");
  } catch {
    return "";
  }
}

function toView(r: OrderRow): OrderView {
  const inv = r.invitations ?? {};
  return {
    id: r.id as string,
    reference: r.reference as string,
    status: r.status as OrderStatus,
    kind: r.kind as OrderView["kind"],
    addons: knownAddons(r.addon_keys as string[] | null),
    requestedSlug: (r.requested_slug as string) ?? null,
    amount: r.amount as number,
    listPrice: r.list_price as number,
    discount: r.discount as number,
    adminNote: (r.admin_note as string) ?? null,
    createdAt: r.created_at as string,
    paidAt: (r.paid_at as string) ?? null,
    proofUploadedAt: (r.proof_uploaded_at as string) ?? null,
    unread: newsOf(r).some(
      (m) => m.sender !== "customer" && (!r.customer_seen_at || m.created_at > (r.customer_seen_at as string)),
    ),
    invitation: {
      id: inv.id as string,
      slug: inv.slug as string,
      status: inv.status as string,
      title: titleOf(inv.content_draft),
    },
  };
}

// ---------------------------------------------------------------------------
// Host
// ---------------------------------------------------------------------------

/** Options an admin has switched on in the database, among those this version of the site can sell. */
export async function addonsOnSale(): Promise<AddonKey[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase.from("addons").select("key").eq("active", true);
  return knownAddons(data?.map((a) => a.key as string));
}

const linkInput = z.object({ invitationId: z.uuid(), slug: z.string().max(48) });

/** Is this chosen link still free? The order checks it again when it is created and when it is confirmed. */
export async function checkCustomLink(input: z.infer<typeof linkInput>): Promise<ActionResult<{ free: boolean }>> {
  const parsed = linkInput.safeParse(input);
  if (!parsed.success || !checkSlug(parsed.data.slug).ok) return fail("invalid_slug");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase.rpc("slug_is_free", {
    p_slug: parsed.data.slug,
    p_invitation: parsed.data.invitationId,
  });
  if (error) return fail("server", error.message);
  return ok({ free: data === true });
}

export async function previewPromo(code: string): Promise<ActionResult<PromoPreview>> {
  const parsed = z.string().trim().min(2).max(40).safeParse(code);
  if (!parsed.success) return fail("invalid_promo");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase.rpc("promo_preview", { p_code: parsed.data });
  if (error) return fail("server", error.message);
  const row = (data as { kind: "percent" | "amount"; value: number }[] | null)?.[0];
  return row ? ok(row) : fail("invalid_promo");
}

const orderInput = z.object({
  invitationId: z.uuid(),
  addons: z.array(z.enum(ADDONS.map((a) => a.key))).max(ADDONS.length),
  slug: z.string().trim().max(48).optional(),
  promo: z.string().trim().max(40).optional(),
});

export async function createOrder(input: z.infer<typeof orderInput>): Promise<ActionResult<{ reference: string }>> {
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { invitationId, addons, slug, promo } = parsed.data;
  const wantsLink = addons.includes("custom_link");
  if (wantsLink && !checkSlug(slug ?? "").ok) return fail("invalid_slug");
  const { data, error } = await a.supabase
    .rpc("create_order", {
      p_invitation: invitationId,
      p_plan: PLAN.key,
      p_promo: promo || null,
      ...(addons.length ? { p_addons: addons, p_slug: wantsLink ? slug : null } : {}),
    })
    .single();
  if (error) return fromDb(error.message);
  revalidatePath("/[locale]/compte", "layout");
  return ok({ reference: (data as { reference: string }).reference });
}

export async function listMyOrders(): Promise<ActionResult<OrderView[]>> {
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .eq("user_id", a.user.id)
    .order("created_at", { ascending: false });
  if (error) return fail("server", error.message);
  return ok((data as unknown as OrderRow[]).map(toView));
}

export async function getMyOrder(reference: string): Promise<ActionResult<OrderView>> {
  if (!/^BAB-\d{4,9}$/.test(reference)) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .eq("reference", reference)
    .eq("user_id", a.user.id)
    .maybeSingle();
  if (error) return fail("server", error.message);
  if (!data) return fail("not_found");
  return ok(toView(data as unknown as OrderRow));
}

/** Payment destinations (Flouci, D17, RIB) come from server env settings, never from the browser. */
export async function paymentMethods(): Promise<{ method: ManualMethod; destination: string; holder?: string }[]> {
  const res = await manualProviderFromEnv().createCheckout({ id: "", reference: "", amount: 0, currency: "TND", status: "pending" });
  return "methods" in res ? res.methods : [];
}

type ProofUpload = { ok: true; assetId: string } | { ok: false; error: ActionResult<never> };

/** Stores a payment proof in the private bucket after checking its real type (5 MB max). */
async function uploadProof(
  a: Extract<Authed, { ok: true }>,
  order: { id: string; invitation_id: string },
  file: File,
): Promise<ProofUpload> {
  if (file.size > PROOF_MAX_BYTES) return { ok: false, error: fail("file_too_large") };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffProof(bytes);
  if (!type) return { ok: false, error: fail("file_type") };
  const service = getServiceSupabase();
  if (!service) return { ok: false, error: fail("not_configured") };
  const key = `${a.user.id}/${order.id}/${crypto.randomUUID()}.${type.ext}`;
  const up = await service.storage.from("payment-proofs").upload(key, bytes, { contentType: type.mime });
  if (up.error) return { ok: false, error: fail("server", up.error.message) };
  const { data: asset, error } = await a.supabase
    .from("media_assets")
    .insert({
      owner_id: a.user.id,
      invitation_id: order.invitation_id,
      kind: "payment_proof",
      storage_key: `payment-proofs/${key}`,
      mime: type.mime,
      size_bytes: bytes.length,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: fail("server", error.message) };
  return { ok: true, assetId: asset.id as string };
}

/** Host declares a payment: transaction number and/or a screenshot (checked by its bytes, 5 MB max). */
export async function submitProof(formData: FormData): Promise<ActionResult<{ reference: string }>> {
  const reference = String(formData.get("reference") ?? "");
  const method = String(formData.get("method") ?? "");
  const txRef = String(formData.get("txRef") ?? "").trim().slice(0, 120);
  const file = formData.get("file");
  if (!/^BAB-\d{4,9}$/.test(reference) || !["flouci", "d17", "transfer"].includes(method)) return fail("invalid");
  const hasFile = file instanceof File && file.size > 0;
  if (!txRef && !hasFile) return fail("proof_required");

  const a = await authed();
  if (!a.ok) return a.error;
  const { data: order } = await a.supabase
    .from("orders")
    .select("id, invitation_id, status")
    .eq("reference", reference)
    .eq("user_id", a.user.id)
    .maybeSingle();
  if (!order) return fail("not_found");
  if (order.status !== "pending" && order.status !== "rejected") return fail("invalid_status");

  let assetId: string | null = null;
  if (hasFile) {
    const up = await uploadProof(a, order as { id: string; invitation_id: string }, file);
    if (!up.ok) return up.error;
    assetId = up.assetId;
  }

  const { error } = await a.supabase.rpc("submit_payment_proof", {
    p_order: order.id,
    p_method: method,
    p_ref: txRef,
    p_asset: assetId,
  });
  if (error) return fromDb(error.message);
  revalidatePath("/[locale]/compte", "layout");
  revalidatePath("/[locale]/admin", "layout");
  return ok({ reference });
}

// ---------------------------------------------------------------------------
// Order chat (customer and admin)
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  sender: "customer" | "admin" | "system";
  event: "created" | "proof" | "paid" | "rejected" | "cancelled" | null;
  body: string | null;
  createdAt: string;
  /** Short-lived link to the payment proof, when the message carries one. */
  fileUrl: string | null;
  fileMime: string | null;
}

type MessageRow = {
  id: string;
  sender: ChatMessage["sender"];
  event: ChatMessage["event"];
  body: string | null;
  created_at: string;
  media_assets: { storage_key: string; mime: string } | null;
};

const MESSAGE_FIELDS = "id, sender, event, body, created_at, media_assets ( storage_key, mime )";

async function toMessages(rows: MessageRow[]): Promise<ChatMessage[]> {
  const service = getServiceSupabase();
  const out: ChatMessage[] = [];
  for (const m of [...rows].sort((x, y) => x.created_at.localeCompare(y.created_at))) {
    let fileUrl: string | null = null;
    const key = m.media_assets?.storage_key;
    if (key && service) {
      const signed = await service.storage.from("payment-proofs").createSignedUrl(key.replace(/^payment-proofs\//, ""), 600);
      fileUrl = signed.data?.signedUrl ?? null;
    }
    out.push({
      id: m.id,
      sender: m.sender,
      event: m.event,
      body: m.body,
      createdAt: m.created_at,
      fileUrl,
      fileMime: m.media_assets?.mime ?? null,
    });
  }
  return out;
}

/** The customer's own order chat (the join limits it to their own orders, also for an admin account). Opening it marks Babna's messages read. */
export async function getMyOrderChat(orderId: string): Promise<ActionResult<ChatMessage[]>> {
  if (!z.uuid().safeParse(orderId).success) return fail("invalid");
  const a = await authed();
  if (!a.ok) return a.error;
  const { data, error } = await a.supabase
    .from("order_messages")
    .select(`${MESSAGE_FIELDS}, orders!inner ( user_id )`)
    .eq("order_id", orderId)
    .eq("orders.user_id", a.user.id);
  if (error) return fail("server", error.message);
  await a.supabase.rpc("mark_order_seen", { p_order: orderId });
  return ok(await toMessages(data as unknown as MessageRow[]));
}

/**
 * Customer writes in the order chat. A file sent while the order waits for payment is the payment
 * proof: it moves the order to "in review" exactly like the proof form did.
 */
export async function postOrderMessage(formData: FormData): Promise<ActionResult<{ reference: string }>> {
  const reference = String(formData.get("reference") ?? "");
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  const method = String(formData.get("method") ?? "");
  const txRef = String(formData.get("txRef") ?? "").trim().slice(0, 120);
  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;
  if (!/^BAB-\d{4,9}$/.test(reference)) return fail("invalid");
  if (!body && !hasFile) return fail("empty_message");
  if (hasFile && !["flouci", "d17", "transfer"].includes(method)) return fail("invalid");

  const a = await authed();
  if (!a.ok) return a.error;
  const { data: order } = await a.supabase
    .from("orders")
    .select("id, invitation_id, status, reference")
    .eq("reference", reference)
    .eq("user_id", a.user.id)
    .maybeSingle();
  if (!order) return fail("not_found");

  let assetId: string | null = null;
  if (hasFile) {
    if (order.status !== "pending" && order.status !== "rejected") return fail("invalid_status");
    const up = await uploadProof(a, order as { id: string; invitation_id: string }, file);
    if (!up.ok) return up.error;
    assetId = up.assetId;
    const { error } = await a.supabase.rpc("submit_payment_proof", {
      p_order: order.id,
      p_method: method,
      p_ref: txRef,
      p_asset: assetId,
    });
    if (error) return fromDb(error.message);
  }

  const { error } = await a.supabase.rpc("post_order_message", {
    p_order: order.id,
    p_body: body,
    p_asset: assetId,
    p_event: hasFile ? "proof" : null,
  });
  if (error) return fromDb(error.message);
  await alertAdmin(reference, hasFile, body).catch((e) => console.error("[admin-alert]", e));
  revalidatePath("/[locale]/compte", "layout");
  revalidatePath("/[locale]/admin", "layout");
  return ok({ reference });
}

/** Email to Babna (ADMIN_ALERT_EMAIL) when a customer sends a proof or a message. Console until emails are set up. */
async function alertAdmin(reference: string, proof: boolean, body: string) {
  const to = process.env.ADMIN_ALERT_EMAIL?.trim();
  if (!to) return;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://babna.tn";
  const what = proof ? "preuve de paiement" : "nouveau message";
  const link = `${site}/fr/admin/commandes?f=${proof ? "awaiting_confirmation" : "all"}`;
  const text = `${reference} : ${what}.${body ? `\n\n« ${body} »` : ""}\n\n${link}`;
  await emailProvider().send({
    to,
    subject: `Babna · ${reference} : ${what}`,
    text,
    html: `<p><b>${reference}</b> : ${what}.</p>${body ? `<blockquote>${escapeHtml(body)}</blockquote>` : ""}<p><a href="${link}">Ouvrir l'administration</a></p>`,
  });
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface AdminOrder extends OrderView {
  customer: { name: string | null; phone: string | null; email: string | null };
  hostWhatsapp: string | null;
  /** Milliseconds since the proof was sent, measured when the list was read. */
  waitedMs: number;
  payment: { method: string | null; ref: string | null; proofUrl: string | null; proofMime: string | null } | null;
  messages: ChatMessage[];
  /** The customer wrote last: they are waiting for an answer. */
  awaitingReply: boolean;
}

export type AdminFilter = "awaiting_confirmation" | "pending" | "paid" | "rejected" | "all";

export async function listOrdersForAdmin(filter: AdminFilter): Promise<ActionResult<AdminOrder[]>> {
  const a = await adminAuthed();
  if (!a.ok) return a.error;
  let q = a.supabase
    .from("orders")
    .select(
      `${ORDER_FIELDS.replace("content_draft )", "content_draft, host_whatsapp )").replace("order_messages ( sender, event, created_at )", `order_messages ( ${MESSAGE_FIELDS} )`)}, user_id, payments ( method, provider_ref, status, created_at, media_assets ( storage_key, mime ) )`,
    )
    .order("proof_uploaded_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(100);
  if (filter !== "all") q = q.eq("status", filter);
  const { data, error } = await q;
  if (error) return fail("server", error.message);
  const rows = data as unknown as (OrderRow & {
    user_id: string;
    payments: { method: string; provider_ref: string | null; status: string; created_at: string; media_assets: { storage_key: string; mime: string } | null }[];
  })[];

  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const { data: profiles } = userIds.length
    ? await a.supabase.from("profiles").select("user_id, full_name, phone").in("user_id", userIds)
    : { data: [] };
  const service = getServiceSupabase();

  const now = Date.now();
  const out: AdminOrder[] = [];
  for (const r of rows) {
    const last = [...(r.payments ?? [])].sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
    let proofUrl: string | null = null;
    const key = last?.media_assets?.storage_key;
    if (key && service) {
      const path = key.replace(/^payment-proofs\//, "");
      const signed = await service.storage.from("payment-proofs").createSignedUrl(path, 600);
      proofUrl = signed.data?.signedUrl ?? null;
    }
    let email: string | null = null;
    if (service) email = (await service.auth.admin.getUserById(r.user_id)).data.user?.email ?? null;
    const p = profiles?.find((x) => x.user_id === r.user_id);
    const messages = await toMessages((r.order_messages ?? []) as unknown as MessageRow[]);
    const lastPerson = [...messages].reverse().find((m) => m.sender !== "system");
    out.push({
      ...toView(r),
      customer: { name: (p?.full_name as string) ?? null, phone: (p?.phone as string) ?? null, email },
      hostWhatsapp: (r.invitations?.host_whatsapp as string) ?? null,
      waitedMs: r.proof_uploaded_at ? now - new Date(r.proof_uploaded_at as string).getTime() : 0,
      payment: last
        ? { method: last.method, ref: last.provider_ref, proofUrl, proofMime: last.media_assets?.mime ?? null }
        : null,
      messages,
      awaitingReply: lastPerson?.sender === "customer",
    });
  }
  return ok(out);
}

const adminMessageInput = z.object({ orderId: z.uuid(), body: z.string().trim().min(1).max(2000) });

/** Babna answers in the order chat. */
export async function adminPostOrderMessage(input: z.infer<typeof adminMessageInput>): Promise<ActionResult> {
  const parsed = adminMessageInput.safeParse(input);
  if (!parsed.success) return fail("empty_message");
  const a = await adminAuthed();
  if (!a.ok) return a.error;
  const { error } = await a.supabase.rpc("post_order_message", { p_order: parsed.data.orderId, p_body: parsed.data.body });
  if (error) return fromDb(error.message);
  revalidatePath("/[locale]/admin", "layout");
  revalidatePath("/[locale]/compte", "layout");
  return ok(undefined);
}

const decisionInput = z.object({
  orderId: z.uuid(),
  note: z.string().trim().max(500).optional(),
  /** Another chosen link, agreed with the customer because theirs was taken meanwhile. */
  slug: z.string().trim().max(48).optional(),
});

export async function confirmOrder(input: z.infer<typeof decisionInput>): Promise<ActionResult<{ slug: string }>> {
  const parsed = decisionInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const a = await adminAuthed();
  if (!a.ok) return a.error;
  const { orderId, note, slug } = parsed.data;
  if (slug && !checkSlug(slug).ok) return fail("invalid_slug");
  const { data, error } = await a.supabase
    .rpc("admin_confirm_order", { p_order: orderId, p_note: note || null, ...(slug ? { p_slug: slug } : {}) })
    .single();
  if (error) return fromDb(error.message);
  const inv = data as { slug: string; owner_id: string; content_draft: unknown };
  await sendReceipt(parsed.data.orderId).catch((e) => console.error("[receipt]", e));
  revalidatePath("/[locale]/admin", "layout");
  revalidatePath(`/i/${inv.slug}`);
  return ok({ slug: inv.slug });
}

export async function rejectOrder(input: z.infer<typeof decisionInput>): Promise<ActionResult> {
  const parsed = decisionInput.safeParse(input);
  if (!parsed.success || !parsed.data.note) return fail("invalid");
  const a = await adminAuthed();
  if (!a.ok) return a.error;
  const { error } = await a.supabase.rpc("admin_reject_order", { p_order: parsed.data.orderId, p_note: parsed.data.note });
  if (error) return fromDb(error.message);
  revalidatePath("/[locale]/admin", "layout");
  return ok(undefined);
}

/** Receipt email after confirmation (F-PAY-05). Uses the configured EmailProvider (console until Resend is set). */
async function sendReceipt(orderId: string) {
  const service = getServiceSupabase();
  if (!service) return;
  const { data: o } = await service
    .from("orders")
    .select("reference, amount, user_id, invitations ( slug )")
    .eq("id", orderId)
    .single();
  if (!o) return;
  const { data: u } = await service.auth.admin.getUserById(o.user_id as string);
  if (!u.user?.email) return;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://babna.tn";
  const slug = (o.invitations as unknown as { slug: string }).slug;
  const tnd = (Number(o.amount) / 1000).toFixed(3);
  await emailProvider().send({
    to: u.user.email,
    subject: `Babna · Paiement confirmé ${o.reference} / تم تأكيد الدفع`,
    text: `Votre paiement ${o.reference} (${tnd} TND) est confirmé. Votre invitation est en ligne : ${site}/${slug}\n\nتم تأكيد دفعتكم ${o.reference}. دعوتكم متاحة الآن: ${site}/${slug}`,
    html: `<p>Votre paiement <b>${o.reference}</b> (${tnd} TND) est confirmé. Votre invitation est en ligne : <a href="${site}/${slug}">${site}/${slug}</a></p><p>Votre carte imprimable est dans votre espace.</p><hr><p dir="rtl">تم تأكيد دفعتكم <b>${o.reference}</b>. دعوتكم متاحة الآن: <a href="${site}/${slug}">${site}/${slug}</a></p>`,
  });
}
