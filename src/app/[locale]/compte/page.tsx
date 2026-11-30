import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalDraftNotice } from "@/components/account/LocalDraftNotice";
import { listMyInvitations } from "@/lib/actions/invitations";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTemplate, illustrationUrl } from "@/lib/templates";

export default async function MyInvitations({ params }: PageProps<"/[locale]/compte">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, res] = await Promise.all([getDictionary(locale), listMyInvitations()]);
  const items = res.ok ? res.data : [];
  return (
    <>
      <LocalDraftNotice locale={locale} text={t.account.localDraft} action={t.account.importDraft} />
      <div className="flex justify-end">
        <Link href={`/${locale}/modeles`} className="rounded-full bg-bleu px-5 py-2.5 text-sm font-medium text-white">
          + {t.account.new}
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="mt-8 text-nuit/70">{t.account.empty}</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map((inv) => {
            const tpl = getTemplate(inv.templateCode);
            const art = tpl && illustrationUrl(tpl, 0);
            return (
              <li key={inv.id} className="flex gap-4 rounded-2xl border border-nuit/10 bg-white p-4">
                <div
                  aria-hidden
                  className="h-24 w-16 shrink-0 rounded-xl"
                  style={{
                    background: art
                      ? `url(${art}) center / cover`
                      : `linear-gradient(160deg, ${tpl?.palettes[0].sky}, ${tpl?.palettes[0].deep})`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{inv.title || t.account.untitled}</p>
                  <p className="text-sm text-nuit/60">
                    {t.account.status[inv.status]} · {tpl?.name}
                  </p>
                  <p className="text-xs text-nuit/50">
                    {t.account.updated} {formatDate(new Date(inv.updatedAt), locale, { dateStyle: "medium" })}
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
                        <Link href={`/${locale}/compte/invitations/${inv.id}/carte`} className="text-bleu">
                          {t.account.card}
                        </Link>
                        <Link href={`/${locale}/compte/invitations/${inv.id}/paiement`} className="text-nuit/60">
                          {t.account.upgrade}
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
