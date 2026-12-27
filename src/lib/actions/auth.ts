"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale } from "@/lib/i18n/config";
import { getServiceSupabase, getSupabase } from "@/lib/supabase/server";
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
  // this device only: signing out on the phone must not close the session on the computer
  await supabase?.auth.signOut({ scope: "local" });
  redirect(`/${isLocale(locale) ? locale : "fr"}`);
}

/** Date of the privacy policy text the host accepts at sign-up (bump it when the policy changes). */
const PRIVACY_VERSION = "2026-12-21";

const signUpInput = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  // Tunisian or international number: 8 to 15 digits, optional +, spaces, dots and dashes.
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.-]/g, ""))
    .pipe(z.string().regex(/^\+?[0-9]{8,15}$/)),
  password: z.string().min(8).max(72),
  locale: z.enum(["fr", "ar"]),
  /** The host ticked "J'accepte la politique de confidentialité" (required). */
  acceptPrivacy: z.literal(true),
  /** Honeypot: hidden field that people never fill. */
  website: z.string().max(0).optional(),
});

export type SignUpInput = z.input<typeof signUpInput>;
export type SignUpField = "firstName" | "lastName" | "email" | "phone" | "password" | "acceptPrivacy";

/**
 * Classic sign-up (nom, prénom, e-mail, téléphone, mot de passe).
 * The account is created already confirmed, so the host can order right away without an e-mail round trip;
 * the browser then signs in with the same password. Without the service key, falls back to a normal sign-up.
 * Returns `signedIn` when the session cookie is already set (fallback path).
 */
export async function signUpWithPassword(input: SignUpInput): Promise<ActionResult<{ signedIn: boolean }>> {
  const parsed = signUpInput.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return fail("invalid", typeof field === "string" ? field : undefined);
  }
  const { firstName, lastName, email, phone, password, locale } = parsed.data;
  const fullName = `${firstName} ${lastName}`;
  // Proof of consent: when, and which version of /confidentialite the host accepted.
  const metadata = {
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    phone,
    locale,
    privacy_accepted_at: new Date().toISOString(),
    privacy_version: PRIVACY_VERSION,
  };
  const admin = getServiceSupabase();
  if (admin) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (error || !data.user) return authFail(error);
    // The insert trigger made the profile row; add the phone and the language.
    await admin.from("profiles").update({ full_name: fullName, phone, locale }).eq("user_id", data.user.id);
    return ok({ signedIn: false });
  }
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata } });
  if (error || !data.user) return authFail(error);
  // An existing address comes back as a user with no identity and no session.
  if (data.user.identities?.length === 0) return fail("exists");
  if (data.session) await supabase.from("profiles").update({ phone, locale }).eq("user_id", data.user.id);
  return ok({ signedIn: Boolean(data.session) });
}

/** Change (or set, for accounts made by e-mail link) the signed-in host's password. */
export async function changePassword(password: string): Promise<ActionResult> {
  if (password.length < 8 || password.length > 72) return fail("invalid", "password");
  const supabase = await getSupabase();
  if (!supabase) return fail("not_configured");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthenticated");
  const { error } = await supabase.auth.updateUser({ password });
  if (error?.code === "same_password") return ok(undefined);
  return error ? authFail(error) : ok(undefined);
}

function authFail(error: { code?: string; message?: string } | null): ActionResult<never> {
  if (error?.code === "email_exists" || error?.code === "user_already_exists") return fail("exists");
  if (error?.code === "weak_password") return fail("weak_password");
  return fail("server", error?.message);
}
