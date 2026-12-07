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
    <>
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="aurora opacity-80">
          <i />
          <i />
          <i />
        </div>
        <div className="reveal relative mx-auto max-w-6xl px-4 pt-12 pb-10 sm:pt-16">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">{t.catalogue.title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-nuit/70">{t.catalogue.lead}</p>
        </div>
      </section>

      {/* Family shortcuts, sticky under the header */}
      <nav aria-label={t.nav.templates} className="sticky top-[5.25rem] z-20 px-4">
        <ul className="no-scrollbar glass mx-auto flex max-w-6xl gap-2 overflow-x-auto rounded-full p-1.5">
          {THEMES.filter((th) => templatesByTheme(th.key).length > 0).map((theme) => (
            <li key={theme.key} className="shrink-0">
              <a
                href={`#theme-${theme.key}`}
                className="flex min-h-10 items-center rounded-full px-4 text-sm font-medium hover:bg-white"
              >
                {theme[locale]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl px-4 pb-8">
        {THEMES.filter((th) => templatesByTheme(th.key).length > 0).map((theme) => (
          <section
            key={theme.key}
            id={`theme-${theme.key}`}
            className="scroll-mt-40 pt-14"
            aria-labelledby={`theme-${theme.key}-title`}
          >
            <h2
              id={`theme-${theme.key}-title`}
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              {theme[locale]}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {templatesByTheme(theme.key).map((tpl) => {
                const p = tpl.palettes[0];
                const available = isAvailable(tpl);
                return (
                  <li key={tpl.code} className="card-soft lift relative flex flex-col p-2">
                    <div className="arch relative aspect-[3/4]" style={{ background: p.light }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG scene, its CSS motion needs <img> */}
                      <img
                        src={illustrationUrl(tpl, 0)}
                        alt=""
                        aria-hidden
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover object-[center_30%]"
                      />
                      {(tpl.launch || !available) && (
                        <span
                          className={`absolute start-3 bottom-3 rounded-full px-2.5 py-1 text-xs font-semibold ${available ? "bg-white/90 text-[#0b7d72]" : "bg-soleil/90 text-nuit"}`}
                        >
                          {available ? t.catalogue.launch : t.catalogue.soon}
                        </span>
                      )}
                    </div>
                    <div className="absolute end-3 top-3">
                      <FavouriteButton
                        code={tpl.code}
                        initial={favourites.has(tpl.code)}
                        signedIn={signedIn}
                        labels={{ add: t.catalogue.favourite, remove: t.catalogue.unfavourite }}
                      />
                    </div>
                    <div className="flex flex-1 flex-col px-2 pt-3 pb-2">
                      <p className="font-semibold">{tpl.name}</p>
                      <div
                        className="mt-1 flex items-center gap-1.5"
                        aria-label={`${tpl.palettes.length} ${t.catalogue.palettes}`}
                      >
                        {tpl.palettes.map((pal) => (
                          <span
                            key={pal.name}
                            aria-hidden
                            className="size-3.5 rounded-full ring-1 ring-nuit/10"
                            style={{ background: `linear-gradient(135deg, ${pal.light}, ${pal.accent})` }}
                          />
                        ))}
                        <span className="ms-1 text-xs text-nuit/55">
                          {tpl.palettes.length} {t.catalogue.palettes}
                        </span>
                      </div>
                      {available ? (
                        <div className="mt-3 flex flex-col gap-1.5">
                          <Link
                            href={`/${locale}/creer?modele=${tpl.code}`}
                            className="btn btn-primary !min-h-10 !py-2 text-sm"
                          >
                            {t.catalogue.create}
                          </Link>
                          <Link
                            href={`/demo-${tpl.slug}`}
                            className="flex min-h-10 items-center justify-center rounded-full text-sm font-medium text-nuit/70 hover:text-bleu"
                          >
                            {t.catalogue.try}
                          </Link>
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-nuit/60">{t.catalogue.soonHint}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
