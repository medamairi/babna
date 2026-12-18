import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatTnd } from "@/lib/payments/order-state";
import { PLANS } from "@/lib/payments/plans";
import { fill } from "@/lib/site/url";
import { getTemplate, illustrationUrl, isAvailable, LAUNCH_TEMPLATES } from "@/lib/templates";
import { cardImage, COLLECTIONS, collectionOf, FEATURED_CODES } from "@/lib/templates/gallery";

/* Simple line icons (one family, 24px grid, 2px stroke), decorative beside visible text. */
const FEATURE_ICONS = [
  "M5 21V10a7 7 0 0 1 14 0v11M5 21h14M12 13v3", // door
  "M4 6h16M4 12h16M4 18h10", // one week, one link
  "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4", // always up to date
  "M4 20l1.5-4A8 8 0 1 1 9 19z", // WhatsApp message
  "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM14 14h2v2h-2zM18 18h2v2h-2z", // QR card
  "M3 7h18v10H3zM3 11h18M7 15h3", // payment
];

function Check() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

function Scene({ code, className }: { code: string; className: string }) {
  const tpl = getTemplate(code);
  if (!tpl) return null;
  return (
    <div className={className} style={{ background: tpl.palettes[0].light }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG scene, its CSS motion needs <img> */}
      <img src={illustrationUrl(tpl, 0)} alt="" className="h-full w-full object-cover" />
    </div>
  );
}

const rank = (code: string) => {
  const i = FEATURED_CODES.indexOf(code);
  return i === -1 ? FEATURED_CODES.length : i;
};

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const h = t.home;
  const from = formatTnd(Math.min(...PLANS.map((p) => p.price)), locale);
  // Favourites first, then the rest of the collection, as on the catalogue page.
  const gallery = LAUNCH_TEMPLATES.filter(isAvailable).sort(
    (a, b) => rank(a.code) - rank(b.code),
  );
  const collectionName = (tpl: (typeof gallery)[number]) =>
    COLLECTIONS.find((c) => c.key === collectionOf(tpl))?.[locale] ?? "";

  return (
    <>
      {/* Hero */}
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="aurora">
          <i />
          <i />
          <i />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-16 md:grid-cols-[1.1fr_0.9fr] md:pt-16 md:pb-24">
          <div className="reveal">
            <p className="glass inline-flex items-center gap-2 rounded-full py-1.5 ps-1.5 pe-4 text-sm font-medium">
              <span className="rounded-full bg-lagune px-2.5 py-0.5 text-xs font-semibold text-white">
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
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={`/${locale}/modeles`} className="btn btn-primary">
                {h.cta}{" "}
                <span aria-hidden className="inline-block rtl:-scale-x-100">
                  →
                </span>
              </Link>
              <Link href="/demo-sidi-bou" className="btn btn-quiet">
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
              code="SG4"
              className="absolute start-0 top-24 h-[19rem] w-[9.5rem] -rotate-[10deg] overflow-hidden rounded-[2rem] border-[6px] border-white shadow-[var(--shadow-lift)] sm:h-[24rem] sm:w-[12rem]"
            />
            <Scene
              code="SG3"
              className="absolute end-0 top-28 h-[19rem] w-[9.5rem] rotate-[9deg] overflow-hidden rounded-[2rem] border-[6px] border-white shadow-[var(--shadow-lift)] sm:h-[24rem] sm:w-[12rem]"
            />
            <div className="absolute left-1/2 top-0 h-[29rem] w-[14rem] -translate-x-1/2 -rotate-3 rounded-[2.6rem] bg-white p-2.5 shadow-[0_40px_80px_rgb(14_27_51/0.22)] sm:h-[35rem] sm:w-[17rem]">
              <Scene code="SG1" className="h-full w-full overflow-hidden rounded-[2.1rem]" />
            </div>
            <div className="glass absolute end-0 top-10 z-10 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm">
              <span className="grid size-9 place-items-center rounded-xl bg-lagune text-white">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d={FEATURE_ICONS[3]} />
                </svg>
              </span>
              <span>
                <b className="block">{h.chipMabrouk}</b>
                <span className="text-xs text-nuit/60">{h.chipMabroukSub}</span>
              </span>
            </div>
            <div className="glass absolute start-0 bottom-6 z-10 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm">
              <span className="grid size-9 place-items-center rounded-xl bg-bleu text-white">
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
            <span aria-hidden className="inline-block rtl:-scale-x-100">
              →
            </span>
          </Link>
        </div>
        <ul className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6">
          {gallery.map((tpl) => (
            <li key={tpl.code} className="w-56 shrink-0 snap-start">
              <Link href={`/${locale}/creer?modele=${tpl.code}`} className="card-soft lift block p-2">
                <div className="arch aspect-[3/4]" style={{ background: tpl.palettes[0].light }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static 600x800 thumbnail */}
                  <img src={cardImage(tpl, locale)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </div>
                <p className="px-2 pt-3 pb-1">
                  <span className="block truncate font-semibold">{tpl.name}</span>
                  <span className="block truncate text-xs text-nuit/55">{collectionName(tpl)}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="comment" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-10" aria-labelledby="etapes">
        <h2 id="etapes" className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem]">
          {h.stepsStart}
          <em className="accent-serif">{h.stepsAccent}</em>
          {h.stepsEnd}
        </h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {h.steps.map((s, i) => (
            <li key={s.title} className="card-soft p-7">
              <span className="grid size-11 place-items-center rounded-2xl bg-ecume font-display font-semibold text-[#0b7d72]">
                {i + 1}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-nuit/65">{s.text}</p>
            </li>
          ))}
        </ol>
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
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-bleu shadow-[var(--shadow-soft)]">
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

      {/* Closing band */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-6 rounded-[2.25rem] bg-[linear-gradient(135deg,#dff1fb,#d9f4ef_55%,#e9eefc)] p-8 sm:p-14 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              {h.bandStart}
              <em className="accent-serif">{h.bandAccent}</em>
              {h.bandEnd}
            </h2>
            <p className="mt-3 text-nuit/70">{fill(h.bandText, { price: from })}</p>
          </div>
          <Link href={`/${locale}/modeles`} className="btn btn-primary">
            {h.bandCta}{" "}
            <span aria-hidden className="inline-block rtl:-scale-x-100">
              →
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
