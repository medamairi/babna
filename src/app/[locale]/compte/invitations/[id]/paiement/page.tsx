import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getMyInvitationMeta } from "@/lib/actions/invitations";
import { addonsOnSale } from "@/lib/actions/orders";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { slugify } from "@/lib/slug";
import { siteUrl } from "@/lib/site/url";

export default async function CheckoutPage({ params }: PageProps<"/[locale]/compte/invitations/[id]/paiement">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const res = await getMyInvitationMeta(id);
  if (!res.ok) {
    if (res.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/invitations/${id}/paiement`);
    notFound();
  }
  const inv = res.data;
  if (inv.openOrder?.status === "awaiting_confirmation") redirect(`/${locale}/compte/commandes/${inv.openOrder.reference}`);
  const [t, onSale] = await Promise.all([getDictionary(locale), addonsOnSale()]);
  const live = inv.status === "live";
  const addons = onSale.filter((k) => !inv.addons.includes(k));
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{live ? t.checkout.optionsTitle : t.checkout.title}</h2>
      <p className="mt-1 text-nuit/70">
        {live && addons.length === 0 ? t.checkout.noOptions : `${t.checkout.for} « ${inv.title || t.account.untitled} »`}
      </p>
      {inv.openOrder && (
        <Link
          href={`/${locale}/compte/commandes/${inv.openOrder.reference}`}
          className="mt-4 inline-block rounded-full bg-ciel/40 px-4 py-2 text-sm font-medium"
        >
          {t.account.seeOrder} · <span dir="ltr">{inv.openOrder.reference}</span>
        </Link>
      )}
      <div className="mt-8">
        {(!live || addons.length > 0) && (
          <CheckoutForm
            locale={locale}
            invitationId={inv.id}
            live={live}
            addons={addons}
            suggestedSlug={slugify(inv.title)}
            host={siteUrl().replace(/^https?:\/\//, "")}
            t={t.checkout}
            tPricing={t.pricing}
          />
        )}
      </div>
    </div>
  );
}
