"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/invitations/photos";
import { SONG_BUCKET } from "@/lib/song";
import { fail, ok, type ActionResult } from "./result";

const profileInput = z.object({
  fullName: z.string().trim().max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9 ]{8,16})?$/),
  locale: z.enum(["fr", "ar"]),
});

export async function updateProfile(input: z.input<typeof profileInput>): Promise<ActionResult> {
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName || null, phone: parsed.data.phone || null, locale: parsed.data.locale })
    .eq("user_id", auth.user.id);
  return error ? fail("server", error.message) : ok(undefined);
}

type Service = NonNullable<ReturnType<typeof getServiceSupabase>>;

/**
 * What the database does not remove by itself when an account goes: the files, and the orders (kept from cascading so
 * that a sale never disappears by accident). Sales are first noted in the audit log without anything about the person,
 * for the accounts. Returns an error message, or null.
 */
async function removeOrdersAndFiles(admin: Service, userId: string): Promise<string | null> {
  const [orders, files, photoFolders, songFolders] = await Promise.all([
    admin.from("orders").select("id, reference, amount, currency, status, paid_at").eq("user_id", userId),
    admin.from("media_assets").select("storage_key").eq("owner_id", userId).like("storage_key", "payment-proofs/%"),
    admin.storage.from(PHOTO_BUCKET).list(userId, { limit: 1000 }),
    admin.storage.from(SONG_BUCKET).list(userId, { limit: 1000 }),
  ]);
  if (orders.error) return orders.error.message;
  if (files.error) return files.error.message;

  const sales = orders.data.filter((o) => o.paid_at);
  if (sales.length) {
    const { error } = await admin.from("audit_log").insert(
      sales.map((o) => ({
        action: "order.archive",
        entity: "orders",
        entity_id: o.id,
        data: { reference: o.reference, amount: o.amount, currency: o.currency, status: o.status, paid_at: o.paid_at },
      })),
    );
    if (error) return error.message;
  }

  const proofs = files.data.map((f) => (f.storage_key as string).replace(/^payment-proofs\//, ""));
  if (proofs.length) {
    const { error } = await admin.storage.from("payment-proofs").remove(proofs);
    if (error) return error.message;
  }
  // One folder per invitation. No bucket yet (photos not switched on): nothing to remove.
  for (const [name, folders] of [
    [PHOTO_BUCKET, photoFolders],
    [SONG_BUCKET, songFolders],
  ] as const) {
    const bucket = admin.storage.from(name);
    for (const folder of folders.data ?? []) {
      const { data: kept } = await bucket.list(`${userId}/${folder.name}`, { limit: 1000 });
      if (!kept?.length) continue;
      const { error } = await bucket.remove(kept.map((f) => `${userId}/${folder.name}/${f.name}`));
      if (error) return error.message;
    }
  }

  // Payments and messages go with their order. The invitations go before the account, not with it: a version the
  // host published points to them, and the database refuses to remove the account while it does.
  const sold = await admin.from("orders").delete().eq("user_id", userId);
  if (sold.error) return sold.error.message;
  const { error } = await admin.from("invitations").delete().eq("owner_id", userId);
  return error?.message ?? null;
}

/** F-ACC-05: delete the account and everything attached to it (the rest cascades from auth.users). */
export async function deleteAccount(locale: string, confirmation: string): Promise<ActionResult> {
  if (confirmation.trim().toUpperCase() !== "SUPPRIMER" && confirmation.trim() !== "حذف") return fail("invalid");
  const supabase = await getSupabase();
  const admin = getServiceSupabase();
  if (!supabase || !admin) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const leftover = await removeOrdersAndFiles(admin, auth.user.id);
  if (leftover) return fail("server", leftover);
  const { error } = await admin.auth.admin.deleteUser(auth.user.id);
  if (error) return fail("server", error.message);
  await supabase.auth.signOut();
  redirect(`/${locale === "ar" ? "ar" : "fr"}?deleted=1`);
}

/** F-ACC-05: export the host's own data as JSON. */
export async function exportMyData(): Promise<ActionResult<Record<string, unknown>>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const [profile, invitations, favourites, orders] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", auth.user.id).maybeSingle(),
    supabase.from("invitations").select("*").eq("owner_id", auth.user.id),
    supabase.from("favourites").select("*").eq("user_id", auth.user.id),
    supabase.from("orders").select("*").eq("user_id", auth.user.id),
  ]);
  return ok({
    exportedAt: new Date().toISOString(),
    account: { id: auth.user.id, email: auth.user.email },
    profile: profile.data,
    invitations: invitations.data,
    favourites: favourites.data,
    orders: orders.data,
  });
}
