import { notFound, redirect } from "next/navigation";
import { SignInForm } from "@/components/account/SignInForm";
import { safeNext } from "@/lib/actions/auth";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isGoogleSignInEnabled } from "@/lib/supabase/providers";
import { getUser } from "@/lib/supabase/server";

export const metadata = { robots: { index: false } };

export default async function SignInPage({ params, searchParams }: PageProps<"/[locale]/connexion">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const next = await safeNext(typeof sp.next === "string" ? sp.next : undefined, locale);
  if (await getUser()) redirect(next);
  const [t, google] = await Promise.all([getDictionary(locale), isGoogleSignInEnabled()]);
  const error =
    typeof sp.error === "string" && sp.error in t.auth.errors ? (sp.error as keyof typeof t.auth.errors) : undefined;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-semibold">{t.auth.title}</h1>
      <p className="mt-2 text-nuit/70">{t.auth.lead}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {t.auth.errors[error]}
        </p>
      )}
      {isSupabaseConfigured() ? (
        <SignInForm locale={locale} next={next} t={t.auth} google={google} />
      ) : (
        <p className="mt-8 rounded-2xl bg-ecume p-4 text-sm">{t.auth.notConfigured}</p>
      )}
    </div>
  );
}
