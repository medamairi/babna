import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FavouritesMerger } from "@/components/account/FavouritesMerger";
import { signOut } from "@/lib/actions/auth";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getUser } from "@/lib/supabase/server";

// Always per request: depends on the session cookie.
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/compte">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await getUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/compte`);
  const t = await getDictionary(locale);
  const tabs = [
    { href: `/${locale}/compte`, label: t.account.tabs.invitations },
    { href: `/${locale}/compte/commandes`, label: t.account.tabs.orders },
    { href: `/${locale}/compte/favoris`, label: t.account.tabs.favourites },
    { href: `/${locale}/compte/profil`, label: t.account.tabs.profile },
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">{t.account.title}</h1>
        <form action={signOut.bind(null, locale)}>
          <button className="text-sm underline">{t.account.signOut}</button>
        </form>
      </div>
      <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-nuit/10 pb-2">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className="shrink-0 rounded-full px-4 py-2 text-sm font-medium hover:bg-white"
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <FavouritesMerger label={t.account.merged} />
      <div className="mt-8">{children}</div>
    </div>
  );
}
