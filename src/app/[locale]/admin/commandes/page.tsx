import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminOrderCard } from "@/components/admin/AdminOrderCard";
import { listOrdersForAdmin, type AdminFilter } from "@/lib/actions/orders";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { orderItems } from "@/lib/payments/order-items";
import { invitationUrl } from "@/lib/site/url";

const FILTERS: AdminFilter[] = ["awaiting_confirmation", "pending", "paid", "rejected", "all"];

export default async function AdminOrders({ params, searchParams }: PageProps<"/[locale]/admin/commandes">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { f } = await searchParams;
  const filter = FILTERS.includes(f as AdminFilter) ? (f as AdminFilter) : "awaiting_confirmation";
  const [t, res] = await Promise.all([getDictionary(locale), listOrdersForAdmin(filter)]);
  const orders = res.ok ? res.data : [];
  return (
    <>
      <nav className="flex gap-2 overflow-x-auto border-b border-nuit/10 pb-2">
        {FILTERS.map((k) => (
          <Link
            key={k}
            href={`/${locale}/admin/commandes?f=${k}`}
            aria-current={k === filter ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${k === filter ? "bg-nuit text-on-accent" : "hover:bg-surface"}`}
          >
            {t.admin.filters[k]}
          </Link>
        ))}
      </nav>
      {orders.length === 0 ? (
        <p className="mt-8 text-nuit/70">{t.admin.empty}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <AdminOrderCard
                order={o}
                locale={locale}
                liveUrl={invitationUrl(o.invitation.slug)}
                t={t.admin}
                tOrders={t.orders}
                items={orderItems(o, t.pricing)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
