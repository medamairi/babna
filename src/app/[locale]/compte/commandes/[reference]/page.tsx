import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyButton } from "@/components/checkout/CopyButton";
import { PrintButton } from "@/components/checkout/PrintButton";
import { OrderChat } from "@/components/checkout/OrderChat";
import { StatusPill } from "@/components/checkout/StatusPill";
import { getMyOrder, getMyOrderChat, paymentMethods } from "@/lib/actions/orders";
import { formatDate, isLocale, SITE_TIME_ZONE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { orderItems } from "@/lib/payments/order-items";
import { formatTnd } from "@/lib/payments/order-state";
import { VAT_RATE } from "@/lib/payments/plans";
import { babnaContact } from "@/lib/site/contact";
import { fill, invitationUrl } from "@/lib/site/url";

export default async function OrderPage({ params }: PageProps<"/[locale]/compte/commandes/[reference]">) {
  const { locale, reference } = await params;
  if (!isLocale(locale)) notFound();
  const res = await getMyOrder(reference);
  if (!res.ok) {
    if (res.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/commandes/${reference}`);
    notFound();
  }
  const o = res.data;
  const [t, methods, chat] = await Promise.all([getDictionary(locale), paymentMethods(), getMyOrderChat(o.id)]);
  const to = t.orders;
  const amount = formatTnd(o.amount, locale);
  const items = orderItems(o, t.pricing);
  const canPay = o.status === "pending" || o.status === "rejected";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 dir="ltr" className="font-mono text-2xl font-semibold">{o.reference}</h2>
        <StatusPill status={o.status} label={to.status[o.status]} />
        <span className="text-nuit/60">
          {o.invitation.title || t.account.untitled} · {items.map((i) => i.name).join(" + ")}
        </span>
      </div>

      {o.requestedSlug && o.status !== "paid" && (
        <p className="text-sm text-nuit/70">
          {to.requestedLink}{" "}
          <span dir="ltr" className="font-medium text-nuit">
            {invitationUrl(o.requestedSlug).replace(/^https?:\/\//, "")}
          </span>
        </p>
      )}

      {o.status === "rejected" && (
        <p role="status" className="rounded-2xl bg-red-50 p-4 text-red-900">
          {to.rejected} <strong>{o.adminNote}</strong> {to.tryAgain}
        </p>
      )}
      {o.status === "awaiting_confirmation" && (
        <p role="status" className="rounded-2xl bg-amber-50 p-4 text-amber-900">
          {to.waiting}
        </p>
      )}

      {canPay && (
        <section>
          <div className="rounded-2xl bg-surface p-6">
            <h3 className="font-display text-xl font-semibold">{fill(to.payTitle, { amount, ref: o.reference })}</h3>
            <p className="mt-2 text-sm text-nuit/70">{fill(to.payIntro, { ref: o.reference })}</p>
            {methods.length === 0 ? (
              <p className="mt-4 text-sm">{to.noMethods}</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {methods.map((m) => (
                  <li key={m.method} className="flex items-center justify-between gap-3 rounded-xl border border-nuit/10 p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{to.methods[m.method]}</p>
                      <p className="text-xs text-nuit/60">{to.destination[m.method]}</p>
                      <p dir="ltr" className="break-all font-mono text-sm">{m.destination}</p>
                      {m.holder && (
                        <p className="mt-1 text-xs text-nuit/70">
                          {to.holder} <span className="font-medium text-nuit">{m.holder}</span>
                        </p>
                      )}
                    </div>
                    <CopyButton value={m.destination} label={to.copy} done={to.copied} />
                  </li>
                ))}
                <li className="flex items-center justify-between gap-3 rounded-xl bg-ciel/30 p-3">
                  <div>
                    <p className="text-xs text-nuit/60">{to.reference}</p>
                    <p dir="ltr" className="font-mono font-semibold">{o.reference}</p>
                  </div>
                  <CopyButton value={o.reference} label={to.copy} done={to.copied} />
                </li>
              </ul>
            )}
          </div>
        </section>
      )}

      {o.status === "paid" && (
        <>
          <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-emerald-900">
            {to.paid}
          </p>
          <div className="flex flex-wrap gap-3 print:hidden">
            <a href={invitationUrl(o.invitation.slug)} target="_blank" rel="noopener" className="rounded-full bg-bleu px-5 py-2.5 text-sm font-medium text-on-accent">
              {to.seeInvitation}
            </a>
            <Link href={`/${locale}/compte/invitations/${o.invitation.id}/carte`} className="rounded-full border border-nuit/15 bg-surface px-5 py-2.5 text-sm font-medium">
              {to.seeCard}
            </Link>
            {o.addons.includes("opening_video") && (
              <Link href={`/${locale}/compte/invitations/${o.invitation.id}/video`} className="rounded-full border border-nuit/15 bg-surface px-5 py-2.5 text-sm font-medium">
                {t.video.make}
              </Link>
            )}
            <PrintButton label={to.printReceipt} />
          </div>
          <section className="rounded-2xl bg-surface p-6 print:p-0">
            <h3 className="font-display text-xl font-semibold">{to.receiptTitle}</h3>
            <p className="text-sm text-nuit/60">{to.receiptSeller}</p>
            <dl className="mt-4 grid max-w-md grid-cols-2 gap-y-2 text-sm">
              <dt>{to.reference}</dt>
              <dd dir="ltr" className="text-end font-mono">{o.reference}</dd>
              <dt>{to.paidOn}</dt>
              <dd className="text-end">{o.paidAt && formatDate(new Date(o.paidAt), locale, { dateStyle: "long", timeZone: SITE_TIME_ZONE })}</dd>
              <dt>{to.plan}</dt>
              <dd className="text-end">
                {items.map((i) => (
                  <span key={i.key} className="block">
                    {i.name}
                  </span>
                ))}
              </dd>
              <dt>{to.listPrice}</dt>
              <dd className="text-end">{formatTnd(o.listPrice, locale)}</dd>
              {o.listPrice - o.amount > 0 && (
                <>
                  <dt>{t.checkout.discount}</dt>
                  <dd className="text-end">−{formatTnd(o.listPrice - o.amount, locale)}</dd>
                </>
              )}
              <dt className="font-semibold">{to.total}</dt>
              <dd className="text-end font-semibold">{amount}</dd>
              <dt className="text-nuit/60">{to.vat}</dt>
              <dd className="text-end text-nuit/60">{formatTnd(Math.round((o.amount * VAT_RATE) / (1 + VAT_RATE)), locale)}</dd>
            </dl>
          </section>
        </>
      )}

      <OrderChat
        reference={o.reference}
        amount={amount}
        liveUrl={o.status === "paid" ? invitationUrl(o.invitation.slug) : null}
        messages={chat.ok ? chat.data : []}
        canPay={canPay}
        methods={methods.map((m) => m.method)}
        contact={babnaContact()}
        locale={locale}
        t={to}
      />
    </div>
  );
}
