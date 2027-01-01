import { notFound, redirect } from "next/navigation";
import { AccountTabs } from "@/components/account/AccountTabs";
import { FavouritesMerger } from "@/components/account/FavouritesMerger";
import { signOut } from "@/lib/actions/auth";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getUser } from "@/lib/supabase/server";

export const metadata = { robots: { index: false } };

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
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t.account.title}</h1>
        <form action={signOut.bind(null, locale)}>
          <button className="btn btn-quiet !min-h-10 !py-2 text-sm">{t.account.signOut}</button>
        </form>
      </div>
      <AccountTabs tabs={tabs} label={t.account.title} />
      <FavouritesMerger label={t.account.merged} />
      <div className="mt-8">{children}</div>
    </div>
  );
}
