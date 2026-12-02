"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendEmailCode, signInWithGoogle, verifyEmailCode } from "@/lib/actions/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const input =
  "mt-1 w-full rounded-xl border border-nuit/15 bg-white px-3 py-3 text-base focus:border-bleu focus:outline-none";

export function SignInForm({
  locale,
  next,
  t,
  google,
}: {
  locale: Locale;
  next: string;
  t: Dictionary["auth"];
  /** Shown only once Google is enabled in Supabase. */
  google: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<keyof Dictionary["auth"]["errors"] | null>(null);
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError(null);
      const res = await sendEmailCode(email, locale, next);
      if (res.ok) setSent(true);
      else setError(res.error === "invalid" ? "email" : "server");
    });

  const verify = () =>
    start(async () => {
      setError(null);
      const res = await verifyEmailCode(email, code);
      if (res.ok) router.replace(next);
      else setError(res.error === "invalid" ? "code" : "server");
    });

  return (
    <div className="mt-8 space-y-6">
      {!sent ? (
        <form action={send} className="space-y-3">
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
          <button
            disabled={pending}
            className="w-full rounded-full bg-bleu px-5 py-3 font-medium text-white disabled:opacity-60"
          >
            {t.sendCode}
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
          <button
            disabled={pending}
            className="w-full rounded-full bg-bleu px-5 py-3 font-medium text-white disabled:opacity-60"
          >
            {t.verify}
          </button>
          <button type="button" onClick={() => setSent(false)} className="text-sm underline">
            {t.changeEmail}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {t.errors[error]}
        </p>
      )}
      {google && (
        <>
          <div className="flex items-center gap-3 text-sm text-nuit/50">
            <span className="h-px flex-1 bg-nuit/15" />
            {t.or}
            <span className="h-px flex-1 bg-nuit/15" />
          </div>
          <form action={signInWithGoogle.bind(null, locale, next)}>
            <button className="w-full rounded-full border border-nuit/20 bg-white px-5 py-3 font-medium">
              {t.google}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
