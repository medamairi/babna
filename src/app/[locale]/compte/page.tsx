import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalDraftNotice } from "@/components/account/LocalDraftNotice";
import { listMyInvitations } from "@/lib/actions/invitations";
import { formatDate, isLocale, SITE_TIME_ZONE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTemplate } from "@/lib/templates";
import { cardImage } from "@/lib/templates/gallery";
import { templateName } from "@/lib/templates/names";

export default async function MyInvitations({ params }: PageProps<"/[locale]/compte">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, res] = await Promise.all([getDictionary(locale), listMyInvitations()]);
  const items = res.ok ? res.data : [];
  return (
    <>
      <LocalDraftNotice locale={locale} text={t.account.localDraft} action={t.account.importDraft} />
      <div className="flex justify-end">
        <Link href={`/${locale}/modeles`} className="btn btn-primary">
          + {t.account.new}
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="card-soft mt-8 flex flex-col items-center gap-4 p-10 text-center">
          <svg aria-hidden width="56" height="64" viewBox="0 0 56 64" fill="none" stroke="var(--lagune)" strokeWidth="3">
            <path d="M6 62V28a22 22 0 0 1 44 0v34M6 62h44" />
            <circle cx="28" cy="40" r="4" fill="var(--lagune)" stroke="none" />
          </svg>
          <p className="text-nuit/70">{t.account.empty}</p>
          <Link href={`/${locale}/modeles`} className="btn btn-primary">
            {t.account.new}
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map((inv) => {
            const tpl = getTemplate(inv.templateCode);
            const art = tpl && cardImage(tpl, locale);
            return (
              <li key={inv.id} className="card-soft flex gap-4 p-4">
                <div
                  aria-hidden
                  className="arch h-28 w-20 shrink-0"
                  style={{
                    background: art
                      ? `url(${art}) center / cover`
                      : `linear-gradient(160deg, ${tpl?.palettes[0].sky}, ${tpl?.palettes[0].deep})`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{inv.title || t.account.untitled}</p>
                  <p className="text-sm text-nuit/60">
                    {t.account.status[inv.status]} · {tpl && templateName(tpl, locale)}
                  </p>
                  <p className="text-xs text-nuit/50">
                    {t.account.updated} {formatDate(new Date(inv.updatedAt), locale, { dateStyle: "medium", timeZone: SITE_TIME_ZONE })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                    <Link href={`/${locale}/compte/invitations/${inv.id}`} className="text-bleu">
                      {t.account.edit}
                    </Link>
                    {inv.status === "live" ? (
                      <>
                        <a href={`/${inv.slug}`} target="_blank" rel="noopener" className="text-bleu">
                          {t.account.openLive}
                        </a>
                        <Link href={`/${locale}/compte/invitations/${inv.id}/reponses`} className="text-bleu">
                          {t.account.responses}
                        </Link>
                        <Link href={`/${locale}/compte/invitations/${inv.id}/carte`} className="text-bleu">
                          {t.account.card}
                        </Link>
                        {inv.hasVideo && (
                          <Link href={`/${locale}/compte/invitations/${inv.id}/video`} className="text-bleu">
                            {t.account.video}
                          </Link>
                        )}
                        <Link href={`/${locale}/compte/invitations/${inv.id}/paiement`} className="text-nuit/60">
                          {t.account.options}
                        </Link>
                      </>
                    ) : (
                      <Link href={`/${locale}/compte/invitations/${inv.id}/paiement`} className="text-bleu">
                        {inv.status === "awaiting_payment" ? t.account.seeOrder : t.account.pay}
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
