"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  sendEmailCode,
  signInWithGoogle,
  signUpWithPassword,
  verifyEmailCode,
  type SignUpField,
} from "@/lib/actions/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const input = "field";

export type AuthMode = "signin" | "signup";
type ErrorKey = keyof Dictionary["auth"]["errors"];

/**
 * Sign-in page: "Se connecter" (e-mail + mot de passe) and "Créer un compte" (prénom, nom, e-mail, téléphone,
 * mot de passe), or a one-time code sent by e-mail each time. A forgotten password goes through the one-time e-mail code, then the profile page sets a new one.
 */
export function SignInForm({
  locale,
  next,
  t,
  google,
  initialMode,
}: {
  locale: Locale;
  next: string;
  t: Dictionary["auth"];
  /** Shown only once Google is enabled in Supabase. */
  google: boolean;
  initialMode: AuthMode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode | "code" | "forgot">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [person, setPerson] = useState({ firstName: "", lastName: "", phone: "", website: "" });
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, start] = useTransition();

  const go = (to: string) => {
    router.replace(to);
    router.refresh();
  };

  const passwordSignIn = async () => {
    const supabase = getBrowserSupabase();
    if (!supabase) return setError("server");
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (!e) return go(next);
    setError(
      e.code === "invalid_credentials" ? "credentials" : e.code === "email_not_confirmed" ? "unconfirmed" : "server",
    );
  };

  const signIn = () =>
    start(async () => {
      setError(null);
      await passwordSignIn();
    });

  const signUp = () =>
    start(async () => {
      setError(null);
      const res = await signUpWithPassword({
        ...person,
        email,
        password,
        acceptPrivacy: acceptPrivacy as true,
        locale: locale === "ar" ? "ar" : "fr",
      });
      if (res.ok) {
        if (res.data.signedIn) return go(next);
        return passwordSignIn();
      }
      if (res.error === "exists") return setError("exists");
      if (res.error === "weak_password") return setError("password");
      if (res.error === "invalid") {
        const field = res.message as SignUpField | "website" | undefined;
        if (field === "acceptPrivacy") return setError("consent");
        return setError(
          field === "firstName" || field === "lastName"
            ? "name"
            : field === "phone"
              ? "phone"
              : field === "password"
                ? "password"
                : field === "email"
                  ? "email"
                  : "server",
        );
      }
      setError("server");
    });

  const send = () =>
    start(async () => {
      setError(null);
      const res = await sendEmailCode(email, locale, afterCode);
      if (res.ok) setSent(true);
      else setError(res.error === "invalid" ? "email" : "server");
    });

  const verify = () =>
    start(async () => {
      setError(null);
      const res = await verifyEmailCode(email, code);
      if (res.ok) go(afterCode);
      else setError(res.error === "invalid" ? "code" : "server");
    });

  // After a forgotten-password code, the host lands on the profile to choose a new password.
  const afterCode = mode === "forgot" ? `/${locale}/compte/profil#mot-de-passe` : next;

  const switchTo = (m: AuthMode | "code" | "forgot") => {
    setMode(m);
    setError(null);
    setSent(false);
  };

  const emailField = (
    <label className="block text-sm font-medium">
      {t.email}
      <input
        type="email"
        dir="ltr"
        required
        autoComplete="email"
        className={input}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </label>
  );

  const passwordField = (
    <label className="block text-sm font-medium">
      {t.password}
      <span dir="ltr" className="relative block">
        <input
          type={showPassword ? "text" : "password"}
          dir="ltr"
          required
          minLength={mode === "signup" ? 8 : undefined}
          maxLength={72}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={`${input} pe-24`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute end-2 top-1/2 mt-0.5 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-nuit/60 hover:text-bleu"
        >
          {showPassword ? t.hidePassword : t.showPassword}
        </button>
      </span>
      {mode === "signup" && <span className="mt-1 block text-xs font-normal text-nuit/55">{t.passwordHint}</span>}
    </label>
  );

  return (
    <div className="mt-6 space-y-6">
      {(mode === "signin" || mode === "signup") && (
        <div role="tablist" className="grid grid-cols-2 rounded-full bg-nuit/5 p-1 text-sm font-medium">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchTo(m)}
              className={`min-h-10 rounded-full transition-colors ${mode === m ? "bg-surface text-nuit shadow-sm" : "text-nuit/60 hover:text-nuit"}`}
            >
              {m === "signin" ? t.tabSignIn : t.tabSignUp}
            </button>
          ))}
        </div>
      )}

      {mode === "signin" && (
        <form action={signIn} className="space-y-3">
          {emailField}
          {passwordField}
          <button disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
            {t.signIn}
          </button>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <button type="button" onClick={() => switchTo("forgot")} className="underline">
              {t.forgot}
            </button>
            <button type="button" onClick={() => switchTo("code")} className="font-medium text-bleu underline">
              {t.useCode}
            </button>
          </div>
        </form>
      )}

      {mode === "signup" && (
        <form action={signUp} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {t.firstName}
              <input
                required
                maxLength={60}
                autoComplete="given-name"
                className={input}
                value={person.firstName}
                onChange={(e) => setPerson({ ...person, firstName: e.target.value })}
              />
            </label>
            <label className="block text-sm font-medium">
              {t.lastName}
              <input
                required
                maxLength={60}
                autoComplete="family-name"
                className={input}
                value={person.lastName}
                onChange={(e) => setPerson({ ...person, lastName: e.target.value })}
              />
            </label>
          </div>
          {emailField}
          <label className="block text-sm font-medium">
            {t.phone}
            <input
              type="tel"
              dir="ltr"
              required
              autoComplete="tel"
              inputMode="tel"
              placeholder="+216 20 123 456"
              className={input}
              value={person.phone}
              onChange={(e) => setPerson({ ...person, phone: e.target.value })}
            />
          </label>
          {passwordField}
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              required
              checked={acceptPrivacy}
              onChange={(e) => setAcceptPrivacy(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-bleu"
            />
            <span>
              {t.consent.split("{link}")[0]}
              <a
                href={`/${locale}/confidentialite`}
                target="_blank"
                rel="noopener"
                className="font-medium text-bleu underline"
              >
                {t.consentLink}
              </a>
              {t.consent.split("{link}")[1]}
              <span className="mt-1 block text-xs text-nuit/55">{t.consentNote}</span>
            </span>
          </label>
          {/* Honeypot for bots: hidden from people and screen readers. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
            value={person.website}
            onChange={(e) => setPerson({ ...person, website: e.target.value })}
          />
          <button disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
            {t.signUp}
          </button>
        </form>
      )}

      {(mode === "code" || mode === "forgot") &&
        (!sent ? (
          <form action={send} className="space-y-3">
            <h2 className="font-display text-xl font-semibold">{mode === "forgot" ? t.forgotTitle : t.codeTitle}</h2>
            <p className="text-sm text-nuit/70">{mode === "forgot" ? t.forgotLead : t.codeLead}</p>
            {emailField}
            <button disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
              {t.sendCode}
            </button>
            <button type="button" onClick={() => switchTo("signin")} className="text-sm underline">
              {t.back}
            </button>
          </form>
        ) : (
          <form action={verify} className="space-y-3">
            <p className="text-sm">
              {t.codeSent} <strong dir="ltr">{email}</strong>
            </p>
            <label className="block text-sm font-medium">
              {t.code}
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                pattern="[0-9]*"
                maxLength={8}
                required
                className={`${input} tracking-[0.4em]`}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <button disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
              {t.verify}
            </button>
            <button type="button" onClick={() => setSent(false)} className="text-sm underline">
              {t.changeEmail}
            </button>
          </form>
        ))}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {t.errors[error]}
          {error === "exists" && (
            <>
              {" "}
              <button type="button" onClick={() => switchTo("signin")} className="font-medium underline">
                {t.tabSignIn}
              </button>
            </>
          )}
        </p>
      )}

      {google && (mode === "signin" || mode === "signup") && (
        <>
          <div className="flex items-center gap-3 text-sm text-nuit/50">
            <span className="h-px flex-1 bg-nuit/15" />
            {t.or}
            <span className="h-px flex-1 bg-nuit/15" />
          </div>
          <form action={signInWithGoogle.bind(null, locale, next)}>
            <button className="btn btn-quiet w-full">{t.google}</button>
          </form>
        </>
      )}
    </div>
  );
}
