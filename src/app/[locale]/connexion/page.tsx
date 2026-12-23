import { notFound, redirect } from "next/navigation";
import { SignInForm } from "@/components/account/SignInForm";
import { safeNext } from "@/lib/actions/auth";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isGoogleSignInEnabled } from "@/lib/supabase/providers";
import { getUser } from "@/lib/supabase/server";
import { getTemplate, illustrationUrl } from "@/lib/templates";

export const metadata = { robots: { index: false } };

export default async function SignInPage({ params, searchParams }: PageProps<"/[locale]/connexion">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const next = await safeNext(typeof sp.next === "string" ? sp.next : undefined, locale);
  if (await getUser()) redirect(next);
  const [t, google] = await Promise.all([getDictionary(locale), isGoogleSignInEnabled()]);
  const tpl = getTemplate("W2");
  const art = tpl && { url: illustrationUrl(tpl, 0), light: tpl.palettes[0].light };
  const error =
    typeof sp.error === "string" && sp.error in t.auth.errors ? (sp.error as keyof typeof t.auth.errors) : undefined;
  return (
    <section className="relative -mt-20 min-h-[calc(100vh-2rem)] overflow-hidden pt-20">
      <div aria-hidden className="aurora opacity-80">
        <i />
        <i />
        <i />
      </div>
      <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div className="card-soft reveal p-7 sm:p-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t.auth.title}</h1>
          <p className="mt-2 text-nuit/70">{t.auth.lead}</p>
          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {t.auth.errors[error]}
            </p>
          )}
          {isSupabaseConfigured() ? (
            <SignInForm
              locale={locale}
              next={next}
              t={t.auth}
              google={google}
              initialMode={sp.mode === "inscription" ? "signup" : "signin"}
            />
          ) : (
            <p className="mt-8 rounded-2xl bg-ecume p-4 text-sm">{t.auth.notConfigured}</p>
          )}
        </div>
        <div aria-hidden className="relative mx-auto hidden h-[30rem] w-72 md:block">
          <div
            className="arch absolute inset-0 border-[8px] border-surface shadow-[var(--shadow-lift)]"
            style={{ background: art?.light }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG scene */}
            {art && <img src={art.url} alt="" loading="lazy" className="h-full w-full object-cover" />}
          </div>
        </div>
      </div>
    </section>
  );
}
