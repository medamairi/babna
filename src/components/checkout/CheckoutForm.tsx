"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createOrder, previewPromo } from "@/lib/actions/orders";
import { formatTnd } from "@/lib/payments/order-state";
import { PLANS, quote, upgradeTargets, type PlanKey, type PromoPreview } from "@/lib/payments/plans";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PlanFeatures } from "./PlanFeatures";

interface Props {
  locale: Locale;
  invitationId: string;
  currentPlan: PlanKey | null;
  launchRemaining: number;
  t: Dictionary["checkout"];
  tPricing: Dictionary["pricing"];
}

export function CheckoutForm({ locale, invitationId, currentPlan, launchRemaining, t, tPricing }: Props) {
  const router = useRouter();
  const options = currentPlan ? upgradeTargets(currentPlan) : PLANS;
  const [plan, setPlan] = useState<PlanKey>(options.find((p) => p.key === "premium")?.key ?? options[0]?.key ?? "premium");
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<PromoPreview>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const q = quote(plan, { promo, launchOfferActive: launchRemaining > 0, currentPlan });
  const money = (m: number) => formatTnd(m, locale);
  const err = (k: string) => (t.errors as Record<string, string>)[k] ?? t.errors.server;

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
      const r = await createOrder({ invitationId, plan, promo: promo ? code : undefined });
      if (r.ok) router.push(`/${locale}/compte/commandes/${r.data.reference}`);
      else setError(err(r.error));
    });
  }

  if (options.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <fieldset className="grid min-w-0 gap-4 sm:grid-cols-3">
        <legend className="sr-only">{t.plan}</legend>
        {options.map((p) => {
          const pq = quote(p.key, { launchOfferActive: launchRemaining > 0, currentPlan });
          const selected = plan === p.key;
          return (
            <label
              key={p.key}
              className={`relative flex cursor-pointer flex-col rounded-2xl border-2 bg-white p-5 transition ${selected ? "border-bleu shadow-lg shadow-bleu/10" : "border-transparent hover:border-nuit/15"}`}
            >
              <input type="radio" name="plan" value={p.key} checked={selected} onChange={() => setPlan(p.key)} className="sr-only" />
              <span className="font-display text-xl font-semibold">{tPricing.plans[p.key]}</span>
              <span className="mt-2 text-2xl font-semibold">{money(pq.price)}</span>
              {pq.launchOffer && (
                <span className="text-sm text-nuit/60">
                  <s>{money(pq.listPrice)}</s> · {t.launchOffer}
                </span>
              )}
              <PlanFeatures plan={p} t={tPricing} className="mt-4 text-sm" />
            </label>
          );
        })}
      </fieldset>

      <aside className="h-fit rounded-2xl bg-white p-6 lg:sticky lg:top-20">
        <h3 className="font-display text-lg font-semibold">{t.summary}</h3>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt>
              {t.plan} {tPricing.plans[plan]}
            </dt>
            <dd>{money(q.listPrice)}</dd>
          </div>
          {q.upgrade && (
            <div className="flex justify-between gap-4 text-nuit/70">
              <dt>{t.credit}</dt>
              <dd>−{money(q.listPrice - q.price)}</dd>
            </div>
          )}
          {q.launchOffer && (
            <div className="flex justify-between gap-4 text-nuit/70">
              <dt>{t.launchOffer}</dt>
              <dd>−{money(q.listPrice - q.price)}</dd>
            </div>
          )}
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
        <button type="button" onClick={submit} disabled={pending} className="mt-6 w-full rounded-full bg-bleu px-6 py-3 font-medium text-white hover:bg-nuit disabled:opacity-60">
          {t.submit}
        </button>
        <p className="mt-3 text-xs text-nuit/60">{t.notLive}</p>
      </aside>
    </div>
  );
}
