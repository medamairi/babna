import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { templateFontVars } from "@/app/i/fonts";
import { CardStudio } from "@/components/card/CardStudio";
import { getMyInvitationMeta } from "@/lib/actions/invitations";
import { cardArt } from "@/lib/cards/art";
import { cardFontVars } from "@/lib/cards/fonts";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { invitationUrl } from "@/lib/site/url";
import { getTemplate } from "@/lib/templates";

export default async function CardPage({ params }: PageProps<"/[locale]/compte/invitations/[id]/carte">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const res = await getMyInvitationMeta(id);
  if (!res.ok) {
    if (res.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/invitations/${id}/carte`);
    notFound();
  }
  const t = await getDictionary(locale);
  const inv = res.data;
  const template = getTemplate(inv.templateCode);
  if (!template) notFound();
  const live = inv.status === "live" && inv.published;
  return (
    <div className={templateFontVars}>
      <h2 className="font-display text-2xl font-semibold">{t.card.title}</h2>
      <p className="mt-2 max-w-2xl text-nuit/70">{live ? t.card.subtitle : t.card.notLive}</p>
      <div className="mt-8">
        <CardStudio
          content={live ? inv.published! : inv.draft}
          palette={template.palettes[inv.paletteIndex] ?? template.palettes[0]}
          fontVars={cardFontVars(template)}
          art={cardArt(template, inv.paletteIndex)}
          url={invitationUrl(inv.slug)}
          fileName={`babna-${inv.slug}`}
          t={t.card}
          watermark={live ? undefined : t.card.draftWatermark}
          share={Boolean(live)}
        />
      </div>
      {!live && (
        <Link href={`/${locale}/compte/invitations/${id}/paiement`} className="mt-8 inline-block rounded-full bg-bleu px-6 py-3 font-medium text-on-accent">
          {t.account.pay}
        </Link>
      )}
    </div>
  );
}
