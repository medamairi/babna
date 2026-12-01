import { redirect } from "next/navigation";

export default async function AdminHome({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  redirect(`/${locale}/admin/commandes`);
}
