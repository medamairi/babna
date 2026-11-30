import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/account/ProfileForm";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabase, getUser } from "@/lib/supabase/server";

export default async function Profile({ params }: PageProps<"/[locale]/compte/profil">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, user, supabase] = await Promise.all([getDictionary(locale), getUser(), getSupabase()]);
  const { data } =
    user && supabase
      ? await supabase.from("profiles").select("full_name, phone, locale").eq("user_id", user.id).maybeSingle()
      : { data: null };
  return (
    <ProfileForm
      locale={locale}
      email={user?.email ?? ""}
      initial={{
        fullName: (data?.full_name as string) ?? "",
        phone: (data?.phone as string) ?? "",
        locale: data?.locale === "ar" ? "ar" : data?.locale === "fr" ? "fr" : locale,
      }}
      t={t.account.profile}
    />
  );
}
