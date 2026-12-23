"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { checkCustomLink, createOrder, previewPromo } from "@/lib/actions/orders";
import { formatTnd } from "@/lib/payments/order-state";
import { PLAN, addonPrice, quote, type AddonKey, type PromoPreview } from "@/lib/payments/plans";
import { readWanted, writeWanted } from "@/lib/payments/wanted";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { checkSlug, slugify } from "@/lib/slug";
import { PlanFeatures } from "./PlanFeatures";

interface Props {
  locale: Locale;
  invitationId: string;
  /** Already paid and online: only options are for sale. */
  live: boolean;
  /** Options this invitation can still buy. */
  addons: AddonKey[];
  /** First idea for the chosen link, from the names. */
  suggestedSlug: string;
  /** Site address shown before the chosen link ("babna.tn"). */
  host: string;
  t: Dictionary["checkout"];
  tPricing: Dictionary["pricing"];
}

type LinkState = "checking" | "free" | "taken" | "invalid" | "error";

export function CheckoutForm({ locale, invitationId, live, addons, suggestedSlug, host, t, tPricing }: Props) {
  const router = useRouter();
  const [chosen, setChosen] = useState<AddonKey[]>([]);
  const [slug, setSlug] = useState(suggestedSlug);
  const [checked, setChecked] = useState<{ slug: string; state: LinkState } | null>(null);
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<PromoPreview>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const q = quote({ addons: chosen, promo, live });
  const money = (m: number) => formatTnd(m, locale);
  const err = (k: string) => (t.errors as Record<string, string>)[k] ?? t.errors.server;

  // The options the host asked for in the editor come already ticked; they can still be changed or dropped here.
  useEffect(() => {
    const { link, video } = readWanted(invitationId);
    const wanted = addons.filter((k) => (k === "custom_link" ? link !== undefined : k === "opening_video" && video));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setChosen((c) => [...c, ...wanted.filter((k) => !c.includes(k))]);
    if (link && wanted.includes("custom_link")) setSlug(slugify(link));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  const wantsLink = chosen.includes("custom_link");
  const valid = checkSlug(slug).ok;
  const linkState: LinkState = !valid ? "invalid" : checked?.slug === slug ? checked.state : "checking";

  // Ask the server whether the link is free, once the customer stops typing.
  useEffect(() => {
    if (!wantsLink || !valid) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const r = await checkCustomLink({ invitationId, slug }).catch(() => null);
      if (!stale) setChecked({ slug, state: !r?.ok ? "error" : r.data.free ? "free" : "taken" });
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [wantsLink, valid, slug, invitationId]);

  const toggle = (k: AddonKey) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  function applyPromo() {
    setError(null);
    start(async () => {
      const r = await previewPromo(code);
      if (r.ok) setPromo(r.data);
      else {
        setPromo(null);
        setError(err(r.error));
      }
    });
  }

  function submit() {
    setError(null);
    start(async () => {
      const r = await createOrder({
        invitationId,
        addons: chosen,
        slug: wantsLink ? slug : undefined,
        promo: promo ? code : undefined,
      });
      if (r.ok) {
        writeWanted(invitationId, {});
        router.push(`/${locale}/compte/commandes/${r.data.reference}`);
      } else {
        if (r.error === "slug_taken") setChecked({ slug, state: "taken" });
        setError(err(r.error));
      }
    });
  }

  const blocked = (live && chosen.length === 0) || (wantsLink && (linkState === "invalid" || linkState === "taken"));

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        {!live && (
          <section className="rounded-2xl bg-surface p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="font-display text-xl font-semibold">{tPricing.planName}</h3>
              <span className="text-2xl font-semibold">{money(PLAN.price)}</span>
            </div>
            <PlanFeatures t={tPricing} className="mt-4 text-sm" />
          </section>
        )}

        {addons.length > 0 && (
          <fieldset>
            <legend className="font-display text-xl font-semibold">{t.options}</legend>
            <div className="mt-3 space-y-3">
              {addons.map((k) => {
                const on = chosen.includes(k);
                return (
                  <div
                    key={k}
                    className={`rounded-2xl border-2 bg-surface transition ${on ? "border-bleu" : "border-transparent hover:border-nuit/15"}`}
                  >
                    <label className="flex cursor-pointer items-start gap-3 p-5">
                      <input type="checkbox" checked={on} onChange={() => toggle(k)} className="mt-1 size-5 shrink-0 accent-bleu" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{tPricing.addons[k].name}</span>
                        <span className="mt-0.5 block text-sm text-nuit/70">{tPricing.addons[k].text}</span>
                      </span>
                      <span className="shrink-0 font-semibold">+{money(addonPrice(k))}</span>
                    </label>
                    {k === "custom_link" && on && (
                      <div className="border-t border-nuit/10 p-5">
                        <label htmlFor="custom-link" className="text-sm font-medium">
                          {t.link.label}
                        </label>
                        <div
                          dir="ltr"
                          className="mt-1 flex items-center rounded-xl border border-nuit/15 ps-3 focus-within:border-bleu"
                        >
                          <span className="shrink-0 text-sm text-nuit/60">{host}/</span>
                          <input
                            id="custom-link"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[\s_]+/g, "-"))}
                            onBlur={() => setSlug((s) => slugify(s))}
                            maxLength={40}
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-describedby="custom-link-state"
                            className="min-w-0 flex-1 bg-transparent py-2.5 pe-3 font-medium outline-none"
                          />
                        </div>
                        <p
                          id="custom-link-state"
                          role="status"
                          className={`mt-2 text-sm ${linkState === "free" ? "text-emerald-700" : linkState === "checking" ? "text-nuit/60" : "text-red-800"}`}
                        >
                          {t.link[linkState]}
                        </p>
                        {live && <p className="mt-1 text-sm text-nuit/60">{t.link.oldLink}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>

      <aside className="h-fit rounded-2xl bg-surface p-6 lg:sticky lg:top-20">
        <h3 className="font-display text-lg font-semibold">{t.summary}</h3>
        <dl className="mt-4 space-y-2 text-sm">
          {!live && (
            <div className="flex justify-between gap-4">
              <dt>{tPricing.planName}</dt>
              <dd>{money(PLAN.price)}</dd>
            </div>
          )}
          {chosen.map((k) => (
            <div key={k} className="flex justify-between gap-4">
              <dt>{tPricing.addons[k].name}</dt>
              <dd>{money(addonPrice(k))}</dd>
            </div>
          ))}
          {q.discount > 0 && (
            <div className="flex justify-between gap-4 text-nuit/70">
              <dt>{t.discount}</dt>
              <dd>−{money(q.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-nuit/10 pt-3 text-base font-semibold">
            <dt>{t.total}</dt>
            <dd>{money(q.total)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-xs text-nuit/60">
            <dt>{t.vat}</dt>
            <dd>{money(q.vatIncluded)}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <label htmlFor="promo" className="text-sm font-medium">
            {t.promo}
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="promo"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setPromo(null);
              }}
              dir="ltr"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border border-nuit/15 px-3 py-2 uppercase"
            />
            <button type="button" onClick={applyPromo} disabled={pending || code.trim().length < 2} className="rounded-xl border border-nuit/15 px-3 text-sm disabled:opacity-50">
              {t.promoApply}
            </button>
          </div>
          {promo && <p className="mt-1 text-sm text-emerald-700">{t.promoOk}</p>}
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <button type="button" onClick={submit} disabled={pending || blocked} className="mt-6 w-full rounded-full bg-bleu px-6 py-3 font-medium text-on-accent hover:bg-nuit disabled:opacity-60">
          {t.submit}
        </button>
        <p className="mt-3 text-xs text-nuit/60">{live ? t.optionsNotLive : t.notLive}</p>
      </aside>
    </div>
  );
}
