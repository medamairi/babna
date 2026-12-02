import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** Floating glass header. On phones the links fold into a native <details> menu (no client JS). */
export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary["nav"] }) {
  const other = locale === "fr" ? "ar" : "fr";
  const logo =
    locale === "ar" ? "/brand/babna-logo-horizontal-arabe-dabord-light.svg" : "/brand/babna-logo-horizontal-light.svg";
  const links = [
    { href: `/${locale}/modeles`, label: t.templates },
    { href: `/${locale}#comment`, label: t.howItWorks },
    { href: `/${locale}/tarifs`, label: t.pricing },
    { href: `/${locale}/compte`, label: t.account },
  ];
  return (
    <header className="sticky top-3 z-30 px-4 pt-3">
      <nav className="glass mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full py-2 ps-5 pe-2">
        <Link href={`/${locale}`} aria-label="Babna" className="shrink-0">
          <Image src={logo} alt="Babna · بابنا" width={124} height={34} priority />
        </Link>
        <ul className="hidden items-center gap-7 text-[15px] font-medium text-nuit/80 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="transition-colors hover:text-bleu">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <Link
            href={`/${other}`}
            hrefLang={other}
            lang={other}
            className="hidden min-h-11 items-center rounded-full border border-nuit/12 px-4 text-sm font-medium hover:border-bleu sm:inline-flex"
          >
            {t.switchLang}
          </Link>
          <Link href={`/${locale}/modeles`} className="btn btn-primary hidden sm:inline-flex">
            {t.create}
          </Link>
          <details className="group relative md:hidden">
            <summary
              aria-label={t.menu}
              className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full bg-nuit text-white [&::-webkit-details-marker]:hidden"
            >
              <svg
                aria-hidden
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 7h16M4 12h16M4 17h10" className="group-open:hidden" />
                <path d="M6 6l12 12M18 6L6 18" className="hidden group-open:block" />
              </svg>
            </summary>
            <div className="card-soft absolute end-0 top-14 w-64 p-3">
              <ul className="flex flex-col">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="flex min-h-11 items-center rounded-xl px-3 font-medium hover:bg-ecume"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href={`/${other}`}
                    hrefLang={other}
                    lang={other}
                    className="flex min-h-11 items-center rounded-xl px-3 font-medium hover:bg-ecume"
                  >
                    {t.switchLang}
                  </Link>
                </li>
              </ul>
              <Link href={`/${locale}/modeles`} className="btn btn-primary mt-2 w-full">
                {t.create}
              </Link>
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
