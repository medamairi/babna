import Link from "next/link";
import { notFound } from "next/navigation";
import { FavouriteButton } from "@/components/site/FavouriteButton";
import { listFavourites } from "@/lib/actions/favourites";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTemplate } from "@/lib/templates";
import { cardImage } from "@/lib/templates/gallery";
import { templateName } from "@/lib/templates/names";

export default async function Favourites({ params }: PageProps<"/[locale]/compte/favoris">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, res] = await Promise.all([getDictionary(locale), listFavourites()]);
  const templates = (res.ok ? res.data : []).map(getTemplate).filter((x) => x !== undefined);
  if (!templates.length) return <p className="card-soft p-8 text-center text-nuit/70">{t.account.favouritesEmpty}</p>;
  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
      {templates.map((tpl) => {
        const art = cardImage(tpl, locale);
        const p = tpl.palettes[0];
        return (
          <li key={tpl.code} className="card-soft lift p-2">
            <div
              aria-hidden
              className="arch aspect-[3/4]"
              style={{
                background: art ? `url(${art}) center / cover` : `linear-gradient(160deg, ${p.sky}, ${p.deep})`,
              }}
            />
            <div className="flex items-center justify-between gap-2 px-2 pt-3">
              <p className="font-semibold">{templateName(tpl, locale)}</p>
              <FavouriteButton
                code={tpl.code}
                initial
                signedIn
                labels={{ add: t.catalogue.favourite, remove: t.catalogue.unfavourite }}
              />
            </div>
            <div className="flex flex-col gap-1.5 px-2 pt-2 pb-2 text-sm font-medium">
              <Link href={`/${locale}/creer?modele=${tpl.code}`} className="btn btn-primary !min-h-10 !py-2 text-sm">
                {t.catalogue.create}
              </Link>
              <Link
                href={`/demo-${tpl.slug}`}
                className="flex min-h-10 items-center justify-center text-nuit/70 hover:text-bleu"
              >
                {t.catalogue.try}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
