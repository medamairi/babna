import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/actions/orders";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Back-office: visible only to accounts with role "admin" (anyone else gets a 404). */
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale) || !(await isAdmin())) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold">{t.admin.title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  );
}
