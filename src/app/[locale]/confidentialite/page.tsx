import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/site/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/confidentialite">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return pageMetadata(locale, "/confidentialite", t.seo.privacy);
}

/** Privacy policy: Tunisian law 2004-63 (INPDP) first, GDPR-compatible for France later. Text lives in the dictionaries. */
export default async function PrivacyPage({ params }: PageProps<"/[locale]/confidentialite">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = (await getDictionary(locale)).privacy;
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-nuit sm:text-4xl">{t.title}</h1>
      <p className="mt-2 text-sm text-nuit/55">{t.updated}</p>
      <p className="mt-6 leading-relaxed text-nuit/80">{t.intro}</p>
      {t.sections.map((s) => (
        <section key={s.title} className="mt-10">
          <h2 className="font-display text-xl font-semibold text-nuit">{s.title}</h2>
          <ul className="mt-3 space-y-2 leading-relaxed text-nuit/80">
            {s.body.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-12 rounded-2xl bg-ecume p-4 text-sm font-medium text-nuit" dir="auto">
        {t.contact}
      </p>
    </article>
  );
}
