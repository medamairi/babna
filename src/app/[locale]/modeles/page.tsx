import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplateGallery, type GalleryCard } from "@/components/site/TemplateGallery";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/site/seo";
import { isAvailable, TEMPLATES } from "@/lib/templates";
import { cardPictures, COLLECTIONS, collectionOf, FEATURED_CODES, featuredRank, isNew, occasionOf, openingLabel, paperCardUrl } from "@/lib/templates/gallery";
import { templateName } from "@/lib/templates/names";
import { listFavourites } from "@/lib/actions/favourites";

export async function generateMetadata({ params }: PageProps<"/[locale]/modeles">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return pageMetadata(locale, "/modeles", t.seo.catalogue, { n: formatNumber(TEMPLATES.filter(isAvailable).length, locale) });
}

export default async function Catalogue({ params }: PageProps<"/[locale]/modeles">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, favs] = await Promise.all([getDictionary(locale), listFavourites()]);
  const c = t.catalogue;
  const favourites = new Set(favs.ok ? favs.data : []);
  const cards: GalleryCard[] = TEMPLATES.filter(isAvailable).map((tpl) => ({
    code: tpl.code,
    slug: tpl.slug,
    name: templateName(tpl, locale),
    collection: collectionOf(tpl),
    occasion: occasionOf(tpl),
    isNew: isNew(tpl),
    opening: openingLabel(tpl, locale),
    palettes: tpl.palettes.map((p, i) => ({
      name: p.name,
      light: p.light,
      accent: p.accent,
      ...cardPictures(tpl, i, locale),
      card: paperCardUrl(tpl.code, i),
    })),
    favourite: favourites.has(tpl.code),
  }));
  // Collections in page order; inside each, the favourites first (newest on top), then the order of the registry.
  const order = COLLECTIONS.map((col) => col.key);
  cards.sort((a, b) => order.indexOf(a.collection) - order.indexOf(b.collection) || featuredRank(a.code) - featuredRank(b.code));

  return (
    <>
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="aurora opacity-80">
          <i />
          <i />
          <i />
        </div>
        <div className="reveal relative mx-auto max-w-6xl px-4 pt-12 pb-8 sm:pt-16">
          <p className="text-sm font-semibold tracking-wide text-lagune">
            {c.kicker.replace("{n}", formatNumber(cards.length, locale))}
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-6xl">{c.title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-nuit/70">{c.lead}</p>
        </div>
      </section>

      <TemplateGallery
        locale={locale}
        cards={cards}
        collections={COLLECTIONS.map((col) => ({
          key: col.key,
          name: col[locale],
          lead: locale === "ar" ? col.arLead : col.frLead,
        }))}
        featured={FEATURED_CODES}
        signedIn={favs.ok}
        labels={{
          all: c.all,
          allStyles: c.allStyles,
          occasionMariage: c.occasionMariage,
          occasionPro: c.occasionPro,
          occasionFetes: c.occasionFetes,
          soon: c.soon,
          featured: c.featured,
          featuredLead: c.featuredLead,
          isNew: c.isNew,
          create: c.create,
          try: c.try,
          card: c.card,
          cardNote: t.home.carousel.cardNote,
          cardAlt: t.card.alt,
          close: t.home.carousel.close,
          previous: t.home.carousel.previous,
          next: t.home.carousel.next,
          palettes: c.palettes,
          palette: c.palette,
          favourite: c.favourite,
          unfavourite: c.unfavourite,
          count: c.count,
          empty: c.empty,
          hoverHint: c.hoverHint,
        }}
      />
    </>
  );
}
