import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
  const { lang, opening, to, gate } = await searchParams;
  const invitation = await getPublishedInvitation(slug);
  if (!invitation) notFound();
  const template = getTemplate(invitation.templateCode);
  if (!template) notFound();
  const wanted = typeof lang === "string" && isLocale(lang) ? lang : undefined;
  const locale: Locale =
    wanted && invitation.content.languages.includes(wanted) ? wanted : invitation.content.languages[0];
  // Demo links can show any opening (/demo-lagune?opening=envelope) for the catalogue.
  const openingOverride = slug.startsWith("demo-") && isOpeningKey(opening) ? opening : undefined;
  // Personal link (?to=Name): the guest's name on the cover of Signature templates.
  const guestName = typeof to === "string" ? to.replace(/[<>]/g, "").trim().slice(0, 60) || undefined : undefined;
  const gates = ["gatefold", "envelope", "door", "badge", "slide", "palace", "portal"] as const;
  const gateOverride = slug.startsWith("demo-") ? gates.find((g) => g === gate) : undefined;
  return { invitation, template, locale, openingOverride, guestName, gateOverride };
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
  const { invitation, template, locale, openingOverride, guestName, gateOverride } = await load(props);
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
    />
  );
}
