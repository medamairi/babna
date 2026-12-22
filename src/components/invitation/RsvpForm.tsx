"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { submitRsvp } from "@/lib/actions/rsvp";
import type { ActionError } from "@/lib/actions/result";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { RSVP_MAX_MESSAGE, RSVP_MAX_NAME, RSVP_MAX_SEATS } from "@/lib/rsvp";

type T = Dictionary["invitation"];

interface Saved {
  id: string;
  key: string;
  name: string;
  status: "yes" | "no";
  seats: number;
  ceremonyIds: string[];
  message: string;
}

interface Props {
  slug: string;
  locale: Locale;
  t: T;
  /** Ceremonies the guest can pick (only shown when there are several). */
  ceremonies: { id: string; label: string }[];
  /** Secondary way to answer: a WhatsApp message to the host. */
  whatsappHref?: string;
  /** Editor preview: nothing is sent. */
  preview?: boolean;
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const storageKey = (slug: string) => `babna-rsvp:${slug}`;

/**
 * Guest RSVP (F-GST-01), frameless like the rest of the invitation: two answer pills, underlined
 * fields, a big seat counter. The answer is remembered on the phone so the guest can change it.
 */
export function RsvpForm({ slug, locale, t, ceremonies, whatsappHref, preview = false }: Props) {
  const [status, setStatus] = useState<"yes" | "no" | undefined>();
  const [name, setName] = useState("");
  const [seats, setSeats] = useState(1);
  const [picked, setPicked] = useState<string[]>(() => ceremonies.map((c) => c.id));
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [saved, setSaved] = useState<Saved | undefined>();
  const [editing, setEditing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionError | undefined>();
  const captchaBox = useRef<HTMLDivElement>(null);
  const { load: loadCaptcha, token: captchaToken, reset: resetCaptcha } = useTurnstile(captchaBox, locale);

  useEffect(() => {
    if (preview) return;
    try {
      const raw = localStorage.getItem(storageKey(slug));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the answer saved on this phone
      if (raw) setSaved(JSON.parse(raw) as Saved);
    } catch {
      // Private mode or blocked storage: the guest simply answers again.
    }
  }, [slug, preview]);

  function edit() {
    if (saved) {
      setStatus(saved.status);
      setName(saved.name);
      setSeats(Math.max(1, saved.seats));
      setPicked(saved.ceremonyIds.length ? saved.ceremonyIds : ceremonies.map((c) => c.id));
      setMessage(saved.message);
    }
    setEditing(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!status || !name.trim()) return setError("invalid");
    setError(undefined);
    const input = {
      name: name.trim(),
      status,
      seats: status === "yes" ? seats : 0,
      ceremonyIds: status === "yes" && ceremonies.length > 1 ? picked : [],
      message: message.trim(),
    };
    let result: Saved;
    if (preview) {
      result = { id: "preview", key: "", ...input };
    } else {
      setSending(true);
      const res = await submitRsvp(slug, input, {
        id: saved?.id,
        key: saved?.key,
        website,
        turnstile: await captchaToken(),
      }).catch(() => ({ ok: false as const, error: "server" as ActionError }));
      setSending(false);
      resetCaptcha();
      if (!res.ok) return setError(res.error);
      result = { ...res.data, ...input };
      try {
        localStorage.setItem(storageKey(slug), JSON.stringify(result));
      } catch {
        // Not remembered: fine.
      }
    }
    setSaved(result);
    setEditing(false);
  }

  const line =
    "w-full border-0 border-b border-[var(--inv-ink)]/30 bg-transparent py-3 text-center outline-none placeholder:text-[var(--inv-ink)]/45 focus:border-[var(--inv-deep)]";
  const errorText = error ? (t.rsvpErrors[error as keyof T["rsvpErrors"]] ?? t.rsvpErrors.server) : undefined;
  const showThanks = saved && !editing;

  return (
    <section id="rsvp" className="inv-scene items-center pb-32 text-center" aria-labelledby="rsvp-title">
      <p data-rv className="inv-eyebrow">
        {t.rsvpEyebrow}
      </p>
      {showThanks ? (
        <div aria-live="polite" className="flex flex-col items-center">
          <h2 id="rsvp-title" className="inv-h2 mt-4 max-w-sm !leading-[1.15]">
            {(saved.status === "yes" ? t.rsvpThanksYes : t.rsvpThanksNo).replace("{name}", saved.name)}
          </h2>
          <p className="mt-6 max-w-xs text-sm opacity-75">{preview ? t.rsvpPreview : t.rsvpSaved}</p>
          {saved.status === "yes" && (
            <p className="mt-2 text-sm font-medium" style={{ color: "var(--inv-deep)" }}>
              {t.rsvpSummaryYes.replace("{n}", formatNumber(saved.seats, locale))}
            </p>
          )}
          <button type="button" onClick={edit} className="inv-pill mt-10">
            {t.rsvpChange}
          </button>
        </div>
      ) : (
        <>
          <h2 id="rsvp-title" data-rv className="inv-d1 inv-h2 mt-4 max-w-sm">
            {t.rsvpTitle}
          </h2>
          <form
            data-rv
            onSubmit={onSubmit}
            onFocus={loadCaptcha}
            className="inv-d2 mt-10 flex w-full max-w-sm flex-col items-stretch"
            noValidate
          >
            <div role="radiogroup" aria-label={t.rsvpTitle} className="grid grid-cols-2 gap-2">
              {(["yes", "no"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={status === s}
                  onClick={() => setStatus(s)}
                  className={`inv-pill !px-3 !py-4 !text-[0.7rem] ${status === s ? "inv-pill-solid" : ""}`}
                >
                  {s === "yes" ? t.rsvpYes : t.rsvpNo}
                </button>
              ))}
            </div>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.rsvpName}
              aria-label={t.rsvpName}
              autoComplete="name"
              maxLength={RSVP_MAX_NAME}
              required
              className={`mt-6 text-xl [font-family:var(--inv-heading)] ${line}`}
            />

            {status === "yes" && (
              <div className="mt-8">
                <p className="inv-eyebrow">{t.rsvpSeats}</p>
                <div className="mt-3 flex items-center justify-center gap-8">
                  <button
                    type="button"
                    aria-label={t.rsvpLess}
                    disabled={seats <= 1}
                    onClick={() => setSeats((n) => Math.max(1, n - 1))}
                    className="inv-pill size-12 !p-0 !text-xl disabled:opacity-30"
                  >
                    −
                  </button>
                  <output
                    aria-live="polite"
                    className="w-16 text-6xl leading-none [font-family:var(--inv-heading)]"
                    style={{ color: "var(--inv-deep)" }}
                  >
                    {formatNumber(seats, locale)}
                  </output>
                  <button
                    type="button"
                    aria-label={t.rsvpMore}
                    disabled={seats >= RSVP_MAX_SEATS}
                    onClick={() => setSeats((n) => Math.min(RSVP_MAX_SEATS, n + 1))}
                    className="inv-pill size-12 !p-0 !text-xl disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {status === "yes" && ceremonies.length > 1 && (
              <fieldset className="mt-8">
                <legend className="inv-eyebrow mx-auto">{t.rsvpCeremonies}</legend>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {ceremonies.map((c) => {
                    const on = picked.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setPicked((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))
                        }
                        className={`inv-pill !px-4 !py-2 !tracking-normal normal-case ${on ? "inv-pill-solid" : "opacity-70"}`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.rsvpMessage}
              aria-label={t.rsvpMessage}
              rows={2}
              maxLength={RSVP_MAX_MESSAGE}
              className={`mt-6 resize-none text-lg italic [font-family:var(--inv-heading)] ${line}`}
            />

            {/* Honeypot: hidden from people and screen readers, bots fill it. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -start-[9999px] size-px opacity-0"
            />
            <div ref={captchaBox} className="mt-4 flex justify-center empty:hidden" />

            {errorText && (
              <p role="alert" className="mt-4 text-sm font-medium" style={{ color: "var(--inv-deep)" }}>
                {errorText}
              </p>
            )}

            <button
              type="submit"
              disabled={sending || !status || !name.trim()}
              className="inv-pill inv-pill-solid mt-8 w-full !py-5 !text-sm disabled:opacity-50"
            >
              {sending ? t.rsvpSending : t.rsvpSend}
            </button>
            <p className="mt-3 text-xs opacity-60">
              {t.rsvpPrivacy}{" "}
              <a
                href={`/${locale}/confidentialite`}
                target="_blank"
                rel="noopener"
                className="underline underline-offset-2"
              >
                {t.rsvpPrivacyLink}
              </a>
            </p>
          </form>
        </>
      )}

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block py-3 text-sm underline decoration-[var(--inv-deep)]/40 underline-offset-4 opacity-75"
        >
          {t.rsvpOrWhatsapp}
        </a>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Cloudflare Turnstile (free), only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. The script loads on
 * the first touch of the form, never with the page, so the invitation's first load stays light.
 * ---------------------------------------------------------------------------------------------- */

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function useTurnstile(ref: RefObject<HTMLDivElement | null>, locale: Locale) {
  const widget = useRef<string | undefined>(undefined);
  const tokenRef = useRef<string | undefined>(undefined);
  const waiters = useRef<((t: string | undefined) => void)[]>([]);
  const started = useRef(false);

  function settle(value: string | undefined) {
    tokenRef.current = value;
    for (const w of waiters.current.splice(0)) w(value);
  }

  function load() {
    if (!SITE_KEY || started.current || !ref.current) return;
    started.current = true;
    const render = () => {
      if (!window.turnstile || !ref.current) return;
      widget.current = window.turnstile.render(ref.current, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        language: locale,
        callback: (t: string) => settle(t),
        "expired-callback": () => (tokenRef.current = undefined),
        "error-callback": () => settle(undefined),
      });
    };
    if (window.turnstile) return render();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    s.onerror = () => settle(undefined);
    document.head.appendChild(s);
  }

  /** The current token, waiting up to 8 s for the check to finish. */
  function token(): Promise<string | undefined> {
    if (!SITE_KEY) return Promise.resolve(undefined);
    load();
    if (tokenRef.current) return Promise.resolve(tokenRef.current);
    return new Promise((resolve) => {
      waiters.current.push(resolve);
      setTimeout(() => resolve(tokenRef.current), 8000);
    });
  }

  function reset() {
    tokenRef.current = undefined;
    if (widget.current && window.turnstile) window.turnstile.reset(widget.current);
  }

  return { load, token, reset };
}
