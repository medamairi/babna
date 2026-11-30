import Link from "next/link";
import { notFound } from "next/navigation";
import { FavouriteButton } from "@/components/site/FavouriteButton";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { illustrationUrl, isAvailable, templatesByTheme } from "@/lib/templates";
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
              const available = isAvailable(tpl);
              return (
                <li key={tpl.code} className="overflow-hidden rounded-2xl border border-nuit/10 bg-white">
                  <div
                    className="relative flex aspect-[4/3] items-end overflow-hidden p-4"
                    style={{ background: p.light }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG scene, its CSS motion needs <img> */}
                    <img
                      src={illustrationUrl(tpl, 0)}
                      alt=""
                      aria-hidden
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover object-[center_30%]"
                    />
                    <span aria-hidden className="inv-glass relative rounded-full px-4 py-1 font-accent text-2xl" style={{ color: p.ink }}>
                      {tpl.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4">
                    <div>
                      <p className="font-medium">
                        {tpl.code} · {tpl.name}
                        {tpl.launch && available && (
                          <span className="ms-2 rounded-full bg-ecume px-2 py-0.5 text-xs text-nuit">
                            {t.catalogue.launch}
                          </span>
                        )}
                        {!available && (
                          <span className="ms-2 rounded-full bg-soleil/30 px-2 py-0.5 text-xs text-nuit">
                            {t.catalogue.soon}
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
                    {available ? (
                      <>
                        <Link href={`/${locale}/creer?modele=${tpl.code}`} className="text-bleu hover:underline">
                          {t.catalogue.create}
                        </Link>
                        <Link href={`/demo-${tpl.slug}`} className="text-nuit/70 hover:underline">
                          {t.catalogue.try}
                        </Link>
                      </>
                    ) : (
                      <span className="text-nuit/60">{t.catalogue.soonHint}</span>
                    )}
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
