import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { templateFontVars } from "@/app/i/fonts";
import { CardStudio } from "@/components/card/CardStudio";
import { PlanFeatures } from "@/components/checkout/PlanFeatures";
import { cardArt } from "@/lib/cards/art";
import { cardFontVars } from "@/lib/cards/fonts";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { formatTnd } from "@/lib/payments/order-state";
import { ADDONS, COMING_ADDONS, PLAN } from "@/lib/payments/plans";
import { invitationUrl } from "@/lib/site/url";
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
  const demo = getDemoInvitation("demo-brocart-dor")!;
  const template = getTemplate(demo.templateCode)!;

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
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-14">
        <section className="card-soft mx-auto mt-8 grid max-w-4xl gap-8 rounded-[2rem] p-7 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="flex flex-col">
            <h2 className="font-display text-2xl font-semibold">{tp.planName}</h2>
            <p className="mt-4 font-display text-6xl font-semibold tracking-tight">{formatTnd(PLAN.price, locale)}</p>
            <p className="mt-1 text-sm text-nuit/60">{tp.perInvitation}</p>
            <Link href={`/${locale}/modeles`} className="btn btn-primary mt-8 md:mt-auto">
              {tp.choose}
            </Link>
          </div>
          <PlanFeatures t={tp} />
        </section>

        <section className="mx-auto mt-14 max-w-4xl">
          <h2 className="font-display text-2xl font-semibold">{tp.addonsTitle}</h2>
          <p className="mt-2 text-nuit/70">{tp.addonsText}</p>
          <ul className="mt-5 space-y-3">
            {ADDONS.map((a) => (
              <li key={a.key} className="card-soft flex items-start justify-between gap-6 p-5 sm:p-6">
                <div>
                  <h3 className="font-medium">{tp.addons[a.key].name}</h3>
                  <p className="mt-1 text-sm text-nuit/70">{tp.addons[a.key].text}</p>
                </div>
                <p className="shrink-0 font-display text-xl font-semibold">+{formatTnd(a.price, locale)}</p>
              </li>
            ))}
            {COMING_ADDONS.map((a) => (
              <li key={a.key} className="card-soft flex items-start justify-between gap-6 p-5 sm:p-6">
                <div>
                  <h3 className="flex flex-wrap items-center gap-2 font-medium">
                    {tp.coming[a.key].name}
                    <span className="rounded-full bg-ecume px-2.5 py-0.5 text-xs font-semibold text-lagune">{tp.soon}</span>
                  </h3>
                  <p className="mt-1 text-sm text-nuit/70">{tp.coming[a.key].text}</p>
                </div>
                <p className="shrink-0 font-display text-xl font-semibold">+{formatTnd(a.price, locale)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          className={`card-soft mt-20 grid items-center gap-10 p-6 sm:p-10 md:grid-cols-[minmax(0,340px)_1fr] ${templateFontVars}`}
        >
          <CardStudio
            content={demo.content}
            palette={template.palettes[0]}
            fontVars={cardFontVars(template)}
            art={cardArt(template, 0)}
            url={invitationUrl("amira-youssef")}
            fileName="babna-exemple"
            t={t.card}
            watermark={t.card.watermark}
            compact
          />
          <div>
            <p className="inline-block rounded-full bg-lagune px-3 py-1 text-xs font-semibold text-on-accent">{t.home.cardBadge}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">{tp.cardTitle}</h2>
            <p className="mt-3 max-w-xl text-nuit/75">{tp.cardText}</p>
            <h2 className="mt-10 font-display text-2xl font-semibold">{tp.payTitle}</h2>
            <p className="mt-3 max-w-xl text-nuit/75">{tp.payText}</p>
          </div>
        </section>
      </div>
    </>
  );
}
