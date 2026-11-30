import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 opacity-25" style={{ background: "var(--gradient-signature)" }} />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <h1 className="font-display text-4xl font-semibold leading-tight sm:text-6xl">{t.home.tagline}</h1>
          <p className="mt-6 max-w-2xl text-lg text-nuit/80">{t.home.lead}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/modeles`}
              className="rounded-full bg-bleu px-6 py-3 font-medium text-white hover:bg-nuit"
            >
              {t.home.cta}
            </Link>
            <Link
              href="/demo-lagune"
              className="rounded-full border border-nuit/20 bg-white/70 px-6 py-3 font-medium hover:border-bleu"
            >
              {t.home.demo}
            </Link>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {t.home.features.map((f) => (
          <article key={f.title} className="rounded-2xl border border-nuit/10 bg-white p-6">
            <h2 className="font-display text-lg font-semibold">{f.title}</h2>
            <p className="mt-2 text-nuit/75">{f.text}</p>
          </article>
        ))}
      </section>
    </>
  );
}
