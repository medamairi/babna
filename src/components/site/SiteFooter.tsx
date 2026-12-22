import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function SiteFooter({ locale, t, nav }: { locale: Locale; t: Dictionary["footer"]; nav: Dictionary["nav"] }) {
  const other = locale === "fr" ? "ar" : "fr";
  return (
    <footer className="mt-24 border-t border-nuit/8 bg-white/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xs">
          <Image
            src={
              locale === "ar"
                ? "/brand/babna-logo-horizontal-arabe-dabord-light.svg"
                : "/brand/babna-logo-horizontal-light.svg"
            }
            alt="Babna · بابنا"
            width={124}
            height={34}
          />
          <p className="mt-3 text-sm text-nuit/65">{t.tagline}</p>
        </div>
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-medium text-nuit/75">
          <li>
            <Link href={`/${locale}/modeles`} className="hover:text-bleu">
              {nav.templates}
            </Link>
          </li>
          <li>
            <Link href={`/${locale}/tarifs`} className="hover:text-bleu">
              {nav.pricing}
            </Link>
          </li>
          <li>
            <Link href={`/${locale}/compte`} className="hover:text-bleu">
              {nav.account}
            </Link>
          </li>
          <li>
            <Link href={`/${other}`} hrefLang={other} lang={other} className="hover:text-bleu">
              {nav.switchLang}
            </Link>
          </li>
        </ul>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-nuit/50">
        © Babna · {t.legal} ·{" "}
        <Link href={`/${locale}/confidentialite`} className="hover:text-bleu">
          {t.privacy}
        </Link>{" "}
        ·{" "}
        <Link href={`/${locale}/credits`} className="hover:text-bleu">
          {t.credits}
        </Link>
      </p>
    </footer>
  );
}
