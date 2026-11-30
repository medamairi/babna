"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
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

/** F-ACC-05: delete the account and everything attached to it (cascades from auth.users). */
export async function deleteAccount(locale: string, confirmation: string): Promise<ActionResult> {
  if (confirmation.trim().toUpperCase() !== "SUPPRIMER" && confirmation.trim() !== "حذف") return fail("invalid");
  const supabase = await getSupabase();
  const admin = getServiceSupabase();
  if (!supabase || !admin) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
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
    supabase.from("invitations").select("*"),
    supabase.from("favourites").select("*"),
    supabase.from("orders").select("*"),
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
