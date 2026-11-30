"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale } from "@/lib/i18n/config";
import { getSupabase } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "./result";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Only same-site relative paths are allowed as a return address. */
export const safeNext = async (next: string | undefined, locale: string) =>
  next && next.startsWith("/") && !next.startsWith("//") ? next : `/${isLocale(locale) ? locale : "fr"}/compte`;

/** Step 1 of email sign-in: send a one-time code (and magic link) by email. */
export async function sendEmailCode(email: string, locale: string, next?: string): Promise<ActionResult> {
  const parsed = z.email().safeParse(email.trim().toLowerCase());
  if (!parsed.success) return fail("invalid", "email");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const back = await safeNext(next, locale);
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: `${SITE()}/auth/callback?next=${encodeURIComponent(back)}`, data: { locale } },
  });
  return error ? fail("server", error.message) : ok(undefined);
}

/** Step 2: verify the 6-digit code typed by the host. */
export async function verifyEmailCode(email: string, code: string): Promise<ActionResult> {
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  if (!/^\d{6,8}$/.test(code.trim())) return fail("invalid", "code");
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.trim(),
    type: "email",
  });
  return error ? fail("invalid", "code") : ok(undefined);
}

export async function signInWithGoogle(locale: string, next?: string) {
  const supabase = await getSupabase();
  if (!supabase) redirect(`/${locale}/connexion?error=not_configured`);
  const back = await safeNext(next, locale);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${SITE()}/auth/callback?next=${encodeURIComponent(back)}` },
  });
  if (error || !data.url) redirect(`/${locale}/connexion?error=google`);
  redirect(data.url);
}

export async function signOut(locale: string) {
  const supabase = await getSupabase();
  await supabase?.auth.signOut();
  redirect(`/${isLocale(locale) ? locale : "fr"}`);
}
