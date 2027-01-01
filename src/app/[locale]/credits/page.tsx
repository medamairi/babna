import type { Metadata } from "next";
import { notFound } from "next/navigation";
import credits from "../../../../public/templates-hq/credits.json";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/site/seo";

type Credit = { code: string; palette: number; author: string; source: string; licence: string; page: string };

export async function generateMetadata({ params }: PageProps<"/[locale]/credits">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return pageMetadata(locale, "/credits", t.seo.credits);
}

// CC BY and CC BY-SA ask for the author, the licence and a link: this page carries them for every template photo.
export default async function CreditsPage({ params }: PageProps<"/[locale]/credits">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = (await getDictionary(locale)).photoCredits;
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-display text-3xl text-nuit">{t.title}</h1>
      <p className="mt-3 max-w-2xl text-sm text-nuit/70">{t.intro}</p>
      <ul className="mt-8 divide-y divide-nuit/8 text-sm">
        {(credits as Credit[]).map((c) => (
          <li key={`${c.code}-${c.palette}`} className="flex flex-wrap gap-x-4 gap-y-1 py-3">
            <span className="font-medium text-nuit">
              {t.template} {c.code} · {t.palette} {formatNumber(c.palette, locale)}
            </span>
            <span className="text-nuit/70">
              {t.author}: {c.author || "—"}
            </span>
            <span className="text-nuit/70">
              {t.licence}: {c.licence}
            </span>
            <a href={c.page} className="text-bleu underline-offset-2 hover:underline" rel="noopener" target="_blank">
              {t.source}: {c.source}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
