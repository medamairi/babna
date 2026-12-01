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
    <div className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="font-display text-4xl font-semibold">{tp.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-nuit/75">{tp.subtitle}</p>
      <p className="mt-6 inline-block rounded-full bg-soleil/25 px-4 py-2 text-sm font-medium">
        {fill(tp.launch, { n: LAUNCH_OFFER.limit })}
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => {
          const offer = p.key === LAUNCH_OFFER.plan;
          const popular = p.key === "premium";
          return (
            <section key={p.key} className={`relative flex flex-col rounded-3xl bg-white p-7 ${popular ? "ring-2 ring-bleu" : ""}`}>
              {popular && (
                <span className="absolute -top-3 start-7 rounded-full bg-bleu px-3 py-1 text-xs font-medium text-white">{tp.popular}</span>
              )}
              <h2 className="font-display text-2xl font-semibold">{tp.plans[p.key]}</h2>
              <p className="mt-3">
                <span className="text-4xl font-semibold">{formatTnd(offer ? offerPrice : p.price, locale)}</span>
                {offer && <s className="ms-2 text-nuit/50">{formatTnd(p.price, locale)}</s>}
              </p>
              <p className="text-sm text-nuit/60">{tp.perInvitation}</p>
              <PlanFeatures plan={p} t={tp} className="mt-6 flex-1 text-sm" />
              <Link
                href={`/${locale}/modeles`}
                className={`mt-8 rounded-full px-5 py-3 text-center font-medium ${popular ? "bg-bleu text-white hover:bg-nuit" : "border border-nuit/15 hover:border-bleu"}`}
              >
                {tp.choose}
              </Link>
            </section>
          );
        })}
      </div>

      <section className={`mt-20 grid items-center gap-10 md:grid-cols-[minmax(0,340px)_1fr] ${templateFontVars}`}>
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
          <h2 className="font-display text-3xl font-semibold">{tp.cardTitle}</h2>
          <p className="mt-3 max-w-xl text-nuit/75">{tp.cardText}</p>
          <h2 className="mt-10 font-display text-2xl font-semibold">{tp.payTitle}</h2>
          <p className="mt-3 max-w-xl text-nuit/75">{tp.payText}</p>
        </div>
      </section>
    </div>
  );
}
