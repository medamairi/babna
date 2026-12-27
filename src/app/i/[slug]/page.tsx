import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InvitationView } from "@/components/invitation/InvitationView";
import { invitationTitle } from "@/lib/content/schemas";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getPublishedInvitation } from "@/lib/invitations/store";
import { isOpeningKey } from "@/lib/openings";
import { getTemplate } from "@/lib/templates";

type Props = PageProps<"/i/[slug]">;

async function load({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const { lang, opening, to, gate, palette, real } = query;
  const found = await getPublishedInvitation(slug);
  if (!found) notFound();
  // A former link (before the host chose babna.tn/<names>): go to the current one, keeping ?to= and ?lang=.
  if (found.slug !== slug) {
    const kept = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    redirect(`/${found.slug}${kept.size ? `?${kept}` : ""}`);
  }
  // Demo links can show any palette (/demo-magnolia?palette=2) for the catalogue.
  const paletteNo = slug.startsWith("demo-") && typeof palette === "string" ? Number.parseInt(palette, 10) : NaN;
  const invitation = Number.isInteger(paletteNo) && paletteNo >= 1 ? { ...found, paletteIndex: paletteNo - 1 } : found;
  const template = getTemplate(invitation.templateCode);
  if (!template) notFound();
  const wanted = typeof lang === "string" && isLocale(lang) ? lang : undefined;
  const locale: Locale =
    wanted && invitation.content.languages.includes(wanted) ? wanted : invitation.content.languages[0];
  // Demo links can show any opening (/demo-lagune?opening=envelope) for the catalogue.
  const openingOverride = slug.startsWith("demo-") && isOpeningKey(opening) ? opening : undefined;
  // Personal link (?to=Name): the guest's name on the cover of Signature templates.
  const guestName = typeof to === "string" ? to.replace(/[<>]/g, "").trim().slice(0, 60) || undefined : undefined;
  const gates = ["gatefold", "envelope", "door", "badge", "slide", "palace", "portal", "curtain", "veil", "bloom", "trace", "none"] as const;
  const gateOverride = slug.startsWith("demo-") ? gates.find((g) => g === gate) : undefined;
  // Demo links can preview the photographic realism layer on a drawn template (/demo-pivoine?real=1).
  const realPreview = slug.startsWith("demo-") && real === "1";
  return { invitation, template, locale, openingOverride, guestName, gateOverride, realPreview };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { invitation, locale } = await load(props);
  const title = invitationTitle(invitation.content, locale);
  return {
    title,
    // Invitations are private by default and never indexed (NF-07).
    robots: { index: false, follow: false },
    openGraph: { title, type: "website" },
  };
}

export default async function InvitationPage(props: Props) {
  const { invitation, template, locale, openingOverride, guestName, gateOverride, realPreview } = await load(props);
  const t = await getDictionary(locale);
  return (
    <InvitationView
      invitation={invitation}
      template={template}
      locale={locale}
      t={t.invitation}
      openingOverride={openingOverride}
      guestName={guestName}
      gateOverride={gateOverride}
      realPreview={realPreview}
    />
  );
}
