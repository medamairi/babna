import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary["nav"] }) {
  const other = locale === "fr" ? "ar" : "fr";
  const logo =
    locale === "ar" ? "/brand/babna-logo-horizontal-arabe-dabord-light.svg" : "/brand/babna-logo-horizontal-light.svg";
  return (
    <header className="sticky top-0 z-20 border-b border-nuit/10 bg-chaux/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href={`/${locale}`} aria-label="Babna" className="shrink-0">
          <Image src={logo} alt="Babna · بابنا" width={132} height={36} priority />
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link href={`/${locale}/modeles`} className="hover:text-bleu">
            {t.templates}
          </Link>
          <Link href={`/${locale}/tarifs`} className="hover:text-bleu">
            {t.pricing}
          </Link>
          <Link href={`/${locale}/compte`} className="hidden hover:text-bleu sm:inline">
            {t.account}
          </Link>
          <Link
            href={`/${other}`}
            hrefLang={other}
            lang={other}
            className="rounded-full border border-nuit/15 px-3 py-1 hover:border-bleu"
          >
            {t.switchLang}
          </Link>
        </div>
      </nav>
    </header>
  );
}
