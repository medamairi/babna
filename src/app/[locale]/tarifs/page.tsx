import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { templateFontVars } from "@/app/i/fonts";
import { CardStudio } from "@/components/card/CardStudio";
import { PlanFeatures } from "@/components/checkout/PlanFeatures";
import { cardFontVars } from "@/lib/cards/fonts";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { formatTnd } from "@/lib/payments/order-state";
import { LAUNCH_OFFER, PLANS, getPlan } from "@/lib/payments/plans";
import { fill, invitationUrl } from "@/lib/site/url";
import { getTemplate } from "@/lib/templates";

export async function generateMetadata({ params }: PageProps<"/[locale]/tarifs">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return { title: t.pricing.title, description: t.pricing.subtitle };
}

export default async function PricingPage({ params }: PageProps<"/[locale]/tarifs">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const tp = t.pricing;
  const demo = getDemoInvitation("demo-lagune")!;
  const template = getTemplate(demo.templateCode)!;
  // Static page: the offer is shown from configuration; checkout applies the live counter on the server.
  const offerPrice = getPlan(LAUNCH_OFFER.priceOf)!.price;

  return (
    <>
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="aurora opacity-80">
          <i />
          <i />
          <i />
        </div>
        <div className="reveal relative mx-auto max-w-6xl px-4 pt-12 pb-6 text-center sm:pt-16">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">{tp.title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-nuit/70">{tp.subtitle}</p>
          <p className="glass mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
            <span aria-hidden className="size-2 rounded-full bg-soleil" />
            {fill(tp.launch, { n: LAUNCH_OFFER.limit })}
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-14">
        <div className="mt-8 grid items-stretch gap-5 md:grid-cols-3">
          {PLANS.map((p) => {
            const offer = p.key === LAUNCH_OFFER.plan;
            // While the launch offer runs, Prestige costs the same as Premium: highlight the offer, not "most chosen".
            const popular = LAUNCH_OFFER.limit > 0 ? offer : p.key === "premium";
            return (
              <section
                key={p.key}
                className={`relative flex flex-col rounded-[2rem] p-7 sm:p-8 ${popular ? "bg-nuit text-white shadow-[0_30px_60px_rgb(14_27_51/0.25)] md:-my-3" : "card-soft"}`}
              >
                {popular && (
                  <span className="absolute -top-3 start-7 rounded-full bg-lagune px-3 py-1 text-xs font-semibold text-white">
                    {offer ? tp.offerBadge : tp.popular}
                  </span>
                )}
                <h2 className="font-display text-2xl font-semibold">{tp.plans[p.key]}</h2>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight">
                    {formatTnd(offer ? offerPrice : p.price, locale)}
                  </span>
                  {offer && <s className={popular ? "text-white/50" : "text-nuit/45"}>{formatTnd(p.price, locale)}</s>}
                </p>
                <p className={`text-sm ${popular ? "text-white/65" : "text-nuit/60"}`}>{tp.perInvitation}</p>
                <PlanFeatures plan={p} t={tp} className={`mt-6 flex-1 text-sm`} />
                <Link
                  href={`/${locale}/modeles`}
                  className={`btn mt-8 ${popular ? "bg-white text-nuit hover:bg-ecume" : "btn-quiet"}`}
                >
                  {tp.choose}
                </Link>
              </section>
            );
          })}
        </div>

        <section
          className={`card-soft mt-20 grid items-center gap-10 p-6 sm:p-10 md:grid-cols-[minmax(0,340px)_1fr] ${templateFontVars}`}
        >
          <CardStudio
            content={demo.content}
            palette={template.palettes[0]}
            fontVars={cardFontVars(template)}
            url={invitationUrl("amira-youssef")}
            fileName="babna-exemple"
            t={t.card}
            watermark={t.card.watermark}
            compact
          />
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">{tp.cardTitle}</h2>
            <p className="mt-3 max-w-xl text-nuit/75">{tp.cardText}</p>
            <h2 className="mt-10 font-display text-2xl font-semibold">{tp.payTitle}</h2>
            <p className="mt-3 max-w-xl text-nuit/75">{tp.payText}</p>
          </div>
        </section>
      </div>
    </>
  );
}
