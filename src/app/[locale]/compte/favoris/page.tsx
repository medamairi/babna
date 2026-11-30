import Link from "next/link";
import { notFound } from "next/navigation";
import { FavouriteButton } from "@/components/site/FavouriteButton";
import { listFavourites } from "@/lib/actions/favourites";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTemplate, illustrationUrl } from "@/lib/templates";

export default async function Favourites({ params }: PageProps<"/[locale]/compte/favoris">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, res] = await Promise.all([getDictionary(locale), listFavourites()]);
  const templates = (res.ok ? res.data : []).map(getTemplate).filter((x) => x !== undefined);
  if (!templates.length) return <p className="text-nuit/70">{t.account.favouritesEmpty}</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((tpl) => {
        const art = illustrationUrl(tpl, 0);
        const p = tpl.palettes[0];
        return (
          <li key={tpl.code} className="overflow-hidden rounded-2xl border border-nuit/10 bg-white">
            <div
              aria-hidden
              className="aspect-[4/3]"
              style={{
                background: art ? `url(${art}) center 30% / cover` : `linear-gradient(160deg, ${p.sky}, ${p.deep})`,
              }}
            />
            <div className="flex items-center justify-between gap-2 p-4">
              <p className="font-medium">
                {tpl.code} · {tpl.name}
              </p>
              <FavouriteButton
                code={tpl.code}
                initial
                signedIn
                labels={{ add: t.catalogue.favourite, remove: t.catalogue.unfavourite }}
              />
            </div>
            <div className="flex gap-4 px-4 pb-4 text-sm font-medium">
              <Link href={`/${locale}/creer?modele=${tpl.code}`} className="text-bleu">
                {t.catalogue.create}
              </Link>
              <Link href={`/demo-${tpl.slug}`} className="text-nuit/70">
                {t.catalogue.try}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
