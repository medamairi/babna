import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { siteFontVars } from "../fonts";
import { dirFor, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { InlineScript } from "@/components/site/InlineScript";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { THEME_SCRIPT } from "@/lib/site/theme";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: t.meta.title,
    description: t.meta.description,
    alternates: { languages: { fr: "/fr", ar: "/ar" } },
    icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    // `data-theme` is set by the script before the first paint, so React must not complain about it
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={`site ${siteFontVars} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <InlineScript html={THEME_SCRIPT} />
        <SiteHeader locale={locale} t={t.nav} />
        <main className="flex-1">{children}</main>
        <SiteFooter locale={locale} t={t.footer} nav={t.nav} />
        <WhatsAppButton locale={locale} label={t.nav.whatsapp} />
      </body>
    </html>
  );
}
