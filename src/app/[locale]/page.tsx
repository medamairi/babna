import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayInView } from "@/components/site/PlayInView";
import { StepDemo, type StepDemoTexts } from "@/components/site/StepDemos";
import { StickyCta } from "@/components/site/StickyCta";
import { TemplateCarousel, type CarouselItem } from "@/components/site/TemplateCarousel";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatTnd } from "@/lib/payments/order-state";
import { ADDONS, PLAN } from "@/lib/payments/plans";
import { fill } from "@/lib/site/url";
import { getTemplate, isAvailable, TEMPLATES, type TemplateDefinition } from "@/lib/templates";
import {
  CAROUSEL_CODES,
  cardPictures,
  COLLECTIONS,
  collectionOf,
  OPENING_TILES,
  openingLabel,
  PAPER_CARD_CODES,
  paperCardUrl,
  thumbUrl,
} from "@/lib/templates/gallery";
import { templateName } from "@/lib/templates/names";

/* Simple line icons (one family, 24px grid, 2px stroke), decorative beside visible text. */
const FEATURE_ICONS = [
  "M5 21V10a7 7 0 0 1 14 0v11M5 21h14M12 13v3", // door
  "M4 6h16M4 12h16M4 18h10", // one week, one link
  "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4", // always up to date
  "M4 20l1.5-4A8 8 0 1 1 9 19z", // WhatsApp message
  "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4", // paper card
  "M3 7h18v10H3zM3 11h18M7 15h3", // payment
];

function Check() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

/** The opened invitation of a template on a phone of the hero. */
function Scene({ code, locale, className, main = false }: { code: string; locale: Locale; className: string; main?: boolean }) {
  const tpl = getTemplate(code);
  if (!tpl) return null;
  return (
    <div className={className} style={{ background: tpl.palettes[0].light }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static 600x800 thumbnail */}
      <img
        src={thumbUrl(tpl, 0, "inside", locale)}
        alt=""
        fetchPriority={main ? "auto" : "low"}
        decoding="async"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

const Arrow = () => (
  <span aria-hidden className="inline-block rtl:-scale-x-100">
    →
  </span>
);

/** Step card that lists the paid options (order and pay). */
const ORDER_STEP = 2;

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const h = t.home;
  const collectionName = (tpl: TemplateDefinition) => COLLECTIONS.find((c) => c.key === collectionOf(tpl))?.[locale] ?? "";
  const carousel: CarouselItem[] = CAROUSEL_CODES.map((code) => getTemplate(code))
    .filter((tpl) => tpl !== undefined)
    .map((tpl) => {
      const pictures = cardPictures(tpl, 0, locale);
      return {
        code: tpl.code,
        slug: tpl.slug,
        name: templateName(tpl, locale),
        collection: collectionName(tpl),
        opening: openingLabel(tpl, locale),
        light: tpl.palettes[0].light,
        ...pictures,
        card: paperCardUrl(tpl.code),
        frontIsOpen: pictures.front !== thumbUrl(tpl, 0, "cover"),
      };
    });
  const price = formatTnd(PLAN.price, locale);
  const sample = getTemplate("SG38")!;
  const stepDemo: StepDemoTexts = {
    sample: h.stepDemo,
    template: templateName(sample, locale),
    palettes: sample.palettes.map((p) => ({ light: p.light, accent: p.accent })),
    tabs: t.editor.steps,
    partnerA: t.editor.partnerA,
    partnerB: t.editor.partnerB,
    save: t.editor.saveToAccount,
    price,
    order: {
      transfer: t.orders.methods.transfer,
      toPay: t.orders.status.pending,
      paid: t.orders.status.paid,
      proof: t.orders.chat.proof,
      confirmed: t.orders.chat.events.paid,
    },
    replies: { people: t.rsvps.people },
  };
  const stepVars = {
    n: formatNumber(TEMPLATES.filter(isAvailable).length, locale),
    create: t.catalogue.create,
    getLink: t.editor.publish.getLink,
    price,
  };

  return (
    <>
      {/* Hero */}
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="aurora">
          <i />
          <i />
          <i />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-24 md:grid-cols-[1.1fr_0.9fr] md:pt-16 md:pb-24">
          <div className="reveal">
            <p className="glass inline-flex items-center gap-2 rounded-full py-1.5 ps-1.5 pe-4 text-sm font-medium">
              <span className="rounded-full bg-lagune px-2.5 py-0.5 text-xs font-semibold text-on-accent">
                {h.eyebrowBadge}
              </span>
              {h.eyebrow}
            </p>
            <h1 className="mt-6 font-display text-[2.6rem] leading-[1.06] font-semibold tracking-tight text-balance sm:text-6xl lg:text-[4.1rem]">
              {h.titleStart}
              <em className="accent-serif">{h.titleAccent}</em>
              {h.titleEnd}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-nuit/70">{h.lead}</p>
            <div id="hero-cta" className="mt-9 flex flex-wrap gap-3">
              <Link href={`/${locale}/modeles`} className="btn btn-primary">
                {h.cta}{" "}
                <Arrow />
              </Link>
              <Link href={`/demo-brocart-dor?lang=${locale}`} prefetch={false} className="btn btn-quiet">
                {h.demo}
              </Link>
            </div>
            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm text-nuit/65">
              {h.trust.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="text-lagune">
                    <Check />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Phones with real templates */}
          <div aria-hidden className="relative mx-auto h-[30rem] w-full max-w-md sm:h-[36rem]">
            <Scene
              code="SG25"
              locale={locale}
              className="absolute start-0 top-24 h-[19rem] w-[9.5rem] -rotate-[10deg] overflow-hidden rounded-[2rem] border-[6px] border-surface shadow-[var(--shadow-lift)] sm:h-[24rem] sm:w-[12rem]"
            />
            <Scene
              code="SG42"
              locale={locale}
              className="absolute end-0 top-28 h-[19rem] w-[9.5rem] rotate-[9deg] overflow-hidden rounded-[2rem] border-[6px] border-surface shadow-[var(--shadow-lift)] sm:h-[24rem] sm:w-[12rem]"
            />
            <div className="absolute left-1/2 top-0 h-[29rem] w-[14rem] -translate-x-1/2 -rotate-3 rounded-[2.6rem] bg-surface p-2.5 shadow-[0_40px_80px_rgb(var(--shade)/0.22)] sm:h-[35rem] sm:w-[17rem]">
              <Scene code="SG38" locale={locale} main className="h-full w-full overflow-hidden rounded-[2.1rem]" />
            </div>
            <div className="glass absolute end-0 -top-3 z-10 !bg-surface/90 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm">
              <span className="grid size-9 place-items-center rounded-xl bg-lagune text-on-accent">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d={FEATURE_ICONS[3]} />
                </svg>
              </span>
              <span>
                <b className="block">{h.chipMabrouk}</b>
                <span className="text-xs text-nuit/60">{h.chipMabroukSub}</span>
              </span>
            </div>
            <div className="glass absolute start-0 bottom-2 z-10 !bg-surface/90 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm">
              <span className="grid size-9 place-items-center rounded-xl bg-bleu text-on-accent">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5l3 2" />
                </svg>
              </span>
              <span>
                <b className="block">{h.chipCountdown}</b>
                <span className="text-xs text-nuit/60">{h.chipDate}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Template gallery */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20" aria-labelledby="galerie">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="galerie"
              className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight"
            >
              {h.galleryStart}
              <em className="accent-serif">{h.galleryAccent}</em>
              {h.galleryEnd}
            </h2>
            <p className="mt-3 max-w-xl text-nuit/65">{h.gallerySub}</p>
          </div>
          <Link href={`/${locale}/modeles`} className="btn btn-quiet">
            {h.all}{" "}
            <Arrow />
          </Link>
        </div>
        <div className="-mx-4 mt-8">
          <TemplateCarousel locale={locale} items={carousel} labels={{ title: h.all, ...h.carousel }} />
        </div>
      </section>

      {/* Openings */}
      <section className="mx-auto max-w-6xl px-4 py-10" aria-labelledby="ouvertures">
        <h2 id="ouvertures" className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight">
          {h.openingsStart}
          <em className="accent-serif">{h.openingsAccent}</em>
          {h.openingsEnd}
        </h2>
        <p className="mt-3 max-w-xl text-nuit/65">{h.openingsSub}</p>
        <ul className="no-scrollbar -mx-4 mt-7 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-8 lg:grid lg:grid-cols-9">
          {OPENING_TILES.map(({ key, code }) => (
            <li key={key} className="w-28 shrink-0 snap-start lg:w-auto">
              <a href={`/demo-${getTemplate(code)!.slug}?lang=${locale}`} className="lift block rounded-2xl">
                <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl shadow-[var(--shadow-soft)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static 264x352 picture */}
                  <img src={`/thumbs/small/${code}.webp`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  <span aria-hidden className="absolute end-2 bottom-2 grid size-7 place-items-center rounded-full bg-black/55 text-white">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="rtl:-scale-x-100">
                      <path d="M7 4v16l13-8z" />
                    </svg>
                  </span>
                </span>
                <span className="mt-2 block text-center text-sm font-medium">{h.openings[key]}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* The free paper card */}
      <section id="carte" className="mx-auto max-w-6xl scroll-mt-28 px-4 pt-4 pb-14" aria-labelledby="carte-offerte">
        <div className="card-soft grid items-center gap-8 overflow-hidden rounded-[2rem] p-6 sm:p-10 md:grid-cols-2">
          <div>
            <p className="inline-block rounded-full bg-lagune px-3 py-1 text-xs font-semibold text-on-accent">{h.cardBadge}</p>
            <h2
              id="carte-offerte"
              className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight"
            >
              {h.cardStart}
              <em className="accent-serif">{h.cardAccent}</em>
              {h.cardEnd}
            </h2>
            <p className="mt-3 max-w-xl leading-relaxed text-nuit/70">{h.cardText}</p>
            <ul className="mt-5 space-y-2 text-sm">
              {h.cardPoints.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="mt-0.5 text-lagune">
                    <Check />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto aspect-[5/4] w-full max-w-md max-md:row-start-1">
            {PAPER_CARD_CODES.map((code, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- static 480x677 picture
              <img
                key={code}
                src={paperCardUrl(code)}
                alt={i === 1 ? t.card.alt : ""}
                width={480}
                height={677}
                loading="lazy"
                decoding="async"
                className={`absolute rounded-md shadow-[var(--shadow-lift)] ${
                  ["top-[14%] left-[3%] w-[42%] -rotate-[9deg]", "top-[2%] left-[24%] z-10 w-[52%]", "top-[14%] right-[3%] w-[42%] rotate-[9deg]"][i]
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How to prepare the link */}
      <section id="comment" className="mx-auto max-w-6xl scroll-mt-28 px-4 pt-6" aria-labelledby="etapes">
        <h2 id="etapes" className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem]">
          {h.stepsStart}
          <em className="accent-serif">{h.stepsAccent}</em>
          {h.stepsEnd}
        </h2>
        <p className="mt-3 text-nuit/65 lg:hidden">{h.stepsHint}</p>
        <PlayInView className="no-scrollbar -mx-4 mt-7 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-14 lg:grid lg:grid-cols-6">
          {h.steps.map((s, i) => (
            <li key={s.title} className={`card-soft w-[82%] max-w-80 shrink-0 snap-start p-3 lg:w-auto lg:max-w-none ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
              <StepDemo step={i} t={stepDemo} />
              <div className="px-3 pt-5 pb-4">
                <h3 className="flex items-center gap-3 font-display text-xl font-semibold">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ecume text-base text-lagune">
                    {formatNumber(i + 1, locale)}
                  </span>
                  {s.title}
                </h3>
                <p className="mt-3 leading-relaxed text-nuit/70">{fill(s.text, stepVars)}</p>
                {i === ORDER_STEP && (
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {ADDONS.map((a) => (
                      <li key={a.key} className="flex gap-2 text-nuit/70">
                        <span aria-hidden className="w-[18px] text-center font-semibold text-lagune">
                          +
                        </span>
                        {fill(h.stepsOption, { name: t.pricing.addons[a.key].name, price: formatTnd(a.price, locale) })}
                      </li>
                    ))}
                  </ul>
                )}
                {i === h.steps.length - 1 && (
                  <p className="mt-4 flex gap-2 text-sm">
                    <span className="mt-0.5 text-lagune">
                      <Check />
                    </span>
                    {h.stepsIncluded}
                  </p>
                )}
              </div>
            </li>
          ))}
        </PlayInView>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="atouts">
        <h2 id="atouts" className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem]">
          {h.featuresStart}
          <em className="accent-serif">{h.featuresAccent}</em>
          {h.featuresEnd}
        </h2>
        <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {h.features.map((f, i) => (
            <li key={f.title} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-bleu shadow-[var(--shadow-soft)]">
                <svg
                  aria-hidden
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={FEATURE_ICONS[i % FEATURE_ICONS.length]} />
                </svg>
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-1.5 leading-relaxed text-nuit/65">{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Questions */}
      <section id="questions" className="mx-auto max-w-3xl scroll-mt-28 px-4 pt-4 pb-16" aria-labelledby="faq">
        <h2 id="faq" className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem]">
          {h.faqStart}
          <em className="accent-serif">{h.faqAccent}</em>
          {h.faqEnd}
        </h2>
        <div className="mt-7 space-y-3">
          {h.faq.map((f) => (
            <details key={f.q} className="card-soft group !rounded-2xl">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg
                  aria-hidden
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  className="shrink-0 text-bleu transition-transform group-open:rotate-45"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-nuit/70">{fill(f.a, { price })}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing band */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-6 rounded-[2.25rem] bg-[image:var(--band)] p-8 sm:p-14 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              {h.bandStart}
              <em className="accent-serif">{h.bandAccent}</em>
              {h.bandEnd}
            </h2>
            <p className="mt-3 text-nuit/70">{fill(h.bandText, { price })}</p>
          </div>
          <Link href={`/${locale}/modeles`} className="btn btn-primary">
            {h.bandCta}{" "}
            <Arrow />
          </Link>
        </div>
      </section>

      <StickyCta href={`/${locale}/modeles`} label={h.sticky} watch="hero-cta" />
    </>
  );
}
