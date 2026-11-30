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
                  <Link
                    href={`/${locale}/compte/invitations/${inv.id}`}
                    className="mt-2 inline-block text-sm font-medium text-bleu"
                  >
                    {t.account.edit}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
