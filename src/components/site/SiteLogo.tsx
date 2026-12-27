import Image from "next/image";
import type { Locale } from "@/lib/i18n/config";

/** The logo in both versions; CSS shows the one for the current mode, and the hidden one is not fetched. */
export function SiteLogo({ locale, priority = false }: { locale: Locale; priority?: boolean }) {
  const base = locale === "ar" ? "/brand/babna-logo-horizontal-arabe-dabord" : "/brand/babna-logo-horizontal";
  const size = { width: 124, height: 34 };
  return (
    <>
      <Image src={`${base}-light.svg`} {...size} alt="Babna · بابنا" className="light-only" priority={priority} />
      <Image src={`${base}-dark.svg`} {...size} alt="Babna · بابنا" className="dark-only" loading="lazy" />
    </>
  );
}
