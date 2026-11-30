import Link from "next/link";
import { notFound } from "next/navigation";
import { FavouriteButton } from "@/components/site/FavouriteButton";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { illustrationUrl, templatesByTheme } from "@/lib/templates";
import { THEMES } from "@/lib/templates/themes";
import { listFavourites } from "@/lib/actions/favourites";

export default async function Catalogue({ params }: PageProps<"/[locale]/modeles">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, favs] = await Promise.all([getDictionary(locale), listFavourites()]);
  const signedIn = favs.ok;
  const favourites = new Set(favs.ok ? favs.data : []);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">{t.catalogue.title}</h1>
      <p className="mt-3 max-w-2xl text-nuit/75">{t.catalogue.lead}</p>
      {THEMES.map((theme) => (
        <section key={theme.key} className="mt-12" aria-labelledby={`theme-${theme.key}`}>
          <h2 id={`theme-${theme.key}`} className="font-display text-xl font-semibold">
            {theme[locale]}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templatesByTheme(theme.key).map((tpl) => {
              const p = tpl.palettes[0];
              const art = illustrationUrl(tpl, 0);
              return (
                <li key={tpl.code} className="overflow-hidden rounded-2xl border border-nuit/10 bg-white">
                  <div
                    aria-hidden
                    className="flex aspect-[4/3] items-end p-4"
                    style={{
                      background: art
                        ? `url(${art}) center 30% / cover`
                        : `linear-gradient(160deg, ${p.light}, ${p.sky} 45%, ${p.mid} 75%, ${p.deep})`,
                    }}
                  >
                    <span className="font-accent text-3xl" style={{ color: tpl.dark ? p.light : p.ink }}>
                      {tpl.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4">
                    <div>
                      <p className="font-medium">
                        {tpl.code} · {tpl.name}
                        {tpl.launch && (
                          <span className="ms-2 rounded-full bg-ecume px-2 py-0.5 text-xs text-nuit">
                            {t.catalogue.launch}
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-nuit/60">
                        {tpl.palettes.length} {t.catalogue.palettes}
                      </p>
                    </div>
                    <FavouriteButton
                      code={tpl.code}
                      initial={favourites.has(tpl.code)}
                      signedIn={signedIn}
                      labels={{ add: t.catalogue.favourite, remove: t.catalogue.unfavourite }}
                    />
                  </div>
                  <div className="flex gap-4 px-4 pb-4 text-sm font-medium">
                    <Link href={`/${locale}/creer?modele=${tpl.code}`} className="text-bleu hover:underline">
                      {t.catalogue.create}
                    </Link>
                    <Link href={`/demo-${tpl.slug}`} className="text-nuit/70 hover:underline">
                      {t.catalogue.try}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
