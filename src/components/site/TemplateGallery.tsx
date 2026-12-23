"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FavouriteButton } from "@/components/site/FavouriteButton";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { CollectionKey, Occasion as CardOccasion } from "@/lib/templates/gallery";

export interface GalleryCard {
  code: string;
  slug: string;
  name: string;
  collection: CollectionKey;
  occasion: CardOccasion;
  isNew: boolean;
  opening?: string;
  palettes: { name: string; light: string; accent: string; front: string; back: string }[];
  favourite: boolean;
}

export interface GalleryLabels {
  all: string;
  allStyles: string;
  occasionMariage: string;
  occasionPro: string;
  occasionFetes: string;
  soon: string;
  featured: string;
  featuredLead: string;
  isNew: string;
  create: string;
  try: string;
  palettes: string;
  palette: string;
  favourite: string;
  unfavourite: string;
  count: string;
  empty: string;
  hoverHint: string;
}

type Occasion = "all" | CardOccasion;

/**
 * The catalogue (Dec 16 2026): occasion and collection filters, a favourites row, then one section per collection.
 * Each card shows the closed opening and, on hover or focus, the opened invitation; the colour dots switch palette.
 */
export function TemplateGallery({
  locale,
  cards,
  collections,
  featured,
  signedIn,
  labels,
}: {
  locale: Locale;
  cards: GalleryCard[];
  collections: { key: CollectionKey; name: string; lead: string }[];
  featured: string[];
  signedIn: boolean;
  labels: GalleryLabels;
}) {
  const [occasion, setOccasion] = useState<Occasion>("all");
  const [collection, setCollection] = useState<CollectionKey | "all">("all");

  const visible = useMemo(
    () =>
      cards.filter(
        (c) => (occasion === "all" || c.occasion === occasion) && (collection === "all" || c.collection === collection),
      ),
    [cards, occasion, collection],
  );
  const filtered = occasion !== "all" || collection !== "all";
  const featuredCards = featured.map((code) => cards.find((c) => c.code === code)).filter((c) => c !== undefined);
  const count = (o: Occasion) => cards.filter((c) => o === "all" || c.occasion === o).length;
  const shownCollections = collections.filter((col) =>
    cards.some((c) => c.collection === col.key && (occasion === "all" || c.occasion === occasion)),
  );

  const chip = (active: boolean) =>
    `flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors ${
      active ? "bg-nuit text-on-accent" : "hover:bg-surface"
    }`;

  return (
    <>
      <nav aria-label={labels.all} className="sticky top-[5.25rem] z-20 px-4">
        <div className="glass mx-auto flex max-w-6xl flex-col gap-1 rounded-3xl p-1.5">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto">
            {(
              [
                ["all", labels.all],
                ["mariage", labels.occasionMariage],
                ["fetes", labels.occasionFetes],
                ["pro", labels.occasionPro],
              ] as const
            ).map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  aria-pressed={occasion === key}
                  onClick={() => {
                    setOccasion(key);
                    setCollection("all");
                  }}
                  className={chip(occasion === key)}
                >
                  {label}
                  <span className={`text-xs ${occasion === key ? "text-on-accent/70" : "text-nuit/50"}`}>
                    {formatNumber(count(key), locale)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <ul className="no-scrollbar flex gap-1 overflow-x-auto border-t border-nuit/10 pt-1">
            <li>
              <button
                type="button"
                aria-pressed={collection === "all"}
                onClick={() => setCollection("all")}
                className={chip(collection === "all")}
              >
                {labels.allStyles}
              </button>
            </li>
            {shownCollections.map((col) => (
              <li key={col.key}>
                <button
                  type="button"
                  aria-pressed={collection === col.key}
                  onClick={() => setCollection(col.key)}
                  className={chip(collection === col.key)}
                >
                  {col.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 pb-8">
        {!filtered && (
          <section className="pt-12" aria-labelledby="coups-de-coeur">
            <h2 id="coups-de-coeur" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {labels.featured}
            </h2>
            <p className="mt-2 max-w-2xl text-nuit/65">{labels.featuredLead}</p>
            <ul className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:gap-6">
              {featuredCards.map((c, i) => (
                <li key={c.code} className="w-64 shrink-0 snap-start sm:w-72">
                  <Card card={c} locale={locale} labels={labels} signedIn={signedIn} eager={i < 2} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {filtered ? (
          <section className="pt-12" aria-live="polite">
            <p className="text-sm text-nuit/60">
              {labels.count.replace("{n}", formatNumber(visible.length, locale))}
            </p>
            {visible.length ? (
              <Grid cards={visible} locale={locale} labels={labels} signedIn={signedIn} />
            ) : (
              <p className="mt-6 text-nuit/60">{labels.empty}</p>
            )}
          </section>
        ) : (
          shownCollections.map((col) => (
            <section key={col.key} id={`collection-${col.key}`} className="scroll-mt-44 pt-14" aria-labelledby={`col-${col.key}`}>
              <h2 id={`col-${col.key}`} className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {col.name}
              </h2>
              <p className="mt-2 max-w-2xl text-nuit/65">{col.lead}</p>
              <Grid
                cards={visible.filter((c) => c.collection === col.key)}
                locale={locale}
                labels={labels}
                signedIn={signedIn}
              />
            </section>
          ))
        )}
      </div>
    </>
  );
}

function Grid(props: { cards: GalleryCard[]; locale: Locale; labels: GalleryLabels; signedIn: boolean }) {
  return (
    <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {props.cards.map((c) => (
        <li key={c.code}>
          <Card card={c} locale={props.locale} labels={props.labels} signedIn={props.signedIn} />
        </li>
      ))}
    </ul>
  );
}

function Card({
  card,
  locale,
  labels,
  signedIn,
  eager = false,
}: {
  card: GalleryCard;
  locale: Locale;
  labels: GalleryLabels;
  signedIn: boolean;
  eager?: boolean;
}) {
  const [pal, setPal] = useState(0);
  // The opened invitation shows on hover or keyboard focus only, so it is fetched then: a phone never needs it.
  const [peek, setPeek] = useState(false);
  const p = card.palettes[pal];
  const demo = `/demo-${card.slug}${pal ? `?palette=${pal + 1}` : ""}`;
  return (
    <article
      className="card-soft lift group relative flex h-full flex-col p-2"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPeek(true)}
      onFocus={(e) => e.target.matches(":focus-visible") && setPeek(true)}
    >
      <Link
        href={demo}
        prefetch={false}
        className="relative block aspect-[3/4] overflow-hidden rounded-[1.1rem]"
        style={{ background: p.light }}
        aria-label={`${labels.try} : ${card.name}`}
        title={labels.hoverHint}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static thumbnails, already sized 600x800 */}
        <img
          src={p.front}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        {peek && (
          // eslint-disable-next-line @next/next/no-img-element -- static thumbnails, already sized 600x800
          <img
            src={p.back}
            alt=""
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-focus-within:opacity-100 group-hover:opacity-100"
          />
        )}
        <span className="absolute start-2.5 top-2.5 flex flex-wrap gap-1.5">
          {card.isNew && (
            <span className="rounded-full bg-lagune px-2.5 py-1 text-xs font-semibold text-on-accent shadow-sm">
              {labels.isNew}
            </span>
          )}
        </span>
        {card.opening && (
          <span className="absolute start-2.5 bottom-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-nuit shadow-sm backdrop-blur">
            {card.opening}
          </span>
        )}
      </Link>
      <div className="absolute end-3 top-3">
        <FavouriteButton
          code={card.code}
          initial={card.favourite}
          signedIn={signedIn}
          labels={{ add: labels.favourite, remove: labels.unfavourite }}
        />
      </div>
      <div className="flex flex-1 flex-col px-2 pt-3 pb-2">
        <h3 className="font-semibold">{card.name}</h3>
        {card.palettes.length > 1 ? (
          <div className="mt-1.5 flex items-center gap-1" role="group" aria-label={labels.palettes}>
            {card.palettes.map((pl, i) => (
              <button
                key={pl.name}
                type="button"
                onClick={() => setPal(i)}
                aria-pressed={pal === i}
                aria-label={`${labels.palette} ${pl.name}`}
                title={pl.name}
                className={`grid size-7 place-items-center rounded-full ${pal === i ? "ring-2 ring-nuit/60" : ""}`}
              >
                <span
                  aria-hidden
                  className="size-4 rounded-full ring-1 ring-nuit/15"
                  style={{ background: `linear-gradient(135deg, ${pl.light}, ${pl.accent})` }}
                />
              </button>
            ))}
            <span className="ms-1 text-xs text-nuit/55">
              {formatNumber(card.palettes.length, locale)} {labels.palettes}
            </span>
          </div>
        ) : (
          <div className="mt-1.5 h-7" aria-hidden />
        )}
        <div className="mt-auto flex flex-col gap-1.5 pt-3">
          <Link href={`/${locale}/creer?modele=${card.code}`} prefetch={false} className="btn btn-primary !min-h-10 !py-2 text-sm">
            {labels.create}
          </Link>
          <Link
            href={demo}
            prefetch={false}
            className="flex min-h-10 items-center justify-center rounded-full text-sm font-medium text-nuit/70 hover:text-bleu"
          >
            {labels.try}
          </Link>
        </div>
      </div>
    </article>
  );
}
