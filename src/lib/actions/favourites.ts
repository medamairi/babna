"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { LEGACY_TEMPLATE_CODES, TEMPLATES } from "@/lib/templates";
import { fail, ok, type ActionResult } from "./result";

const codes = new Set(TEMPLATES.map((t) => t.code));
const code = z.string().refine((c) => codes.has(c));

export async function listFavourites(): Promise<ActionResult<string[]>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { data, error } = await supabase.from("favourites").select("template_code").eq("user_id", auth.user.id).order("created_at");
  return error ? fail("server", error.message) : ok(data.map((r) => r.template_code as string));
}

export async function setFavourite(templateCode: string, on: boolean): Promise<ActionResult> {
  if (!code.safeParse(templateCode).success) return fail("invalid");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { error } = on
    ? await supabase.from("favourites").upsert({ user_id: auth.user.id, template_code: templateCode })
    : await supabase.from("favourites").delete().eq("user_id", auth.user.id).eq("template_code", templateCode);
  if (error) return fail("server", error.message);
  revalidatePath("/[locale]/compte", "layout");
  return ok(undefined);
}

/** Favourites collected in the browser before sign-up are merged into the account (F-TPL-02). */
export async function mergeFavourites(list: string[]): Promise<ActionResult<number>> {
  const valid = [...new Set(list.map((c) => LEGACY_TEMPLATE_CODES[c] ?? c))].filter((c) => codes.has(c)).slice(0, 50);
  if (!valid.length) return ok(0);
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const rows = valid.map((template_code) => ({ user_id: auth.user!.id, template_code }));
  const { error } = await supabase.from("favourites").upsert(rows, { ignoreDuplicates: true });
  return error ? fail("server", error.message) : ok(valid.length);
}
