import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getMyInvitationMeta } from "@/lib/actions/invitations";
import { launchOfferRemaining } from "@/lib/actions/orders";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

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
  const [t, remaining] = await Promise.all([getDictionary(locale), launchOfferRemaining()]);
  const upgrading = inv.status === "live";
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{upgrading ? t.checkout.upgradeTitle : t.checkout.title}</h2>
      <p className="mt-1 text-nuit/70">
        {upgrading ? t.checkout.upgradeText : `${t.checkout.for} « ${inv.title || t.account.untitled} »`}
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
        <CheckoutForm
          locale={locale}
          invitationId={inv.id}
          currentPlan={upgrading ? inv.planKey : null}
          launchRemaining={remaining}
          t={t.checkout}
          tPricing={t.pricing}
        />
      </div>
    </div>
  );
}
