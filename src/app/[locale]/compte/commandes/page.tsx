import Link from "next/link";
import { notFound } from "next/navigation";
import { listMyOrders } from "@/lib/actions/orders";
import { formatDate, isLocale, SITE_TIME_ZONE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { orderItems } from "@/lib/payments/order-items";
import { formatTnd } from "@/lib/payments/order-state";
import { StatusPill } from "@/components/checkout/StatusPill";

export default async function MyOrders({ params }: PageProps<"/[locale]/compte/commandes">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, res] = await Promise.all([getDictionary(locale), listMyOrders()]);
  const orders = res.ok ? res.data : [];
  if (orders.length === 0) return <p className="text-nuit/70">{t.orders.empty}</p>;
  return (
    <ul className="divide-y divide-nuit/10 overflow-hidden rounded-2xl bg-surface">
      {orders.map((o) => (
        <li key={o.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 p-4">
          <span dir="ltr" className="font-mono text-sm">{o.reference}</span>
          <span className="min-w-0 flex-1 truncate">
            {o.invitation.title || t.account.untitled} · {orderItems(o, t.pricing).map((i) => i.name).join(" + ")}
          </span>
          <span className="text-sm text-nuit/60">{formatDate(new Date(o.createdAt), locale, { dateStyle: "medium", timeZone: SITE_TIME_ZONE })}</span>
          <span className="font-medium">{formatTnd(o.amount, locale)}</span>
          <StatusPill status={o.status} label={t.orders.status[o.status]} />
          {o.unread && <span className="rounded-full bg-bleu px-3 py-1 text-xs font-medium text-on-accent">{t.orders.chat.unread}</span>}
          <Link href={`/${locale}/compte/commandes/${o.reference}`} className="text-sm font-medium text-bleu">
            {t.orders.open}
          </Link>
        </li>
      ))}
    </ul>
  );
}
