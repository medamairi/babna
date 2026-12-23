import { notFound, redirect } from "next/navigation";
import { templateFontVars } from "@/app/i/fonts";
import { InvitationEditor } from "@/components/editor/InvitationEditor";
import { getMyInvitation } from "@/lib/actions/invitations";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function EditInvitationPage({ params }: PageProps<"/[locale]/compte/invitations/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const res = await getMyInvitation(id);
  if (!res.ok) {
    if (res.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/invitations/${id}`);
    notFound();
  }
  const t = await getDictionary(locale);
  const { id: invitationId, templateCode, paletteIndex, content, updatedAt, publish } = res.data;
  const draft = { templateCode, paletteIndex, content, updatedAt };
  return (
    <div className={templateFontVars}>
      <InvitationEditor
        locale={locale}
        t={t.editor}
        tInvitation={t.invitation}
        tPricing={t.pricing}
        initial={draft}
        mode={{ kind: "cloud", id: invitationId, publish }}
        signedIn
      />
    </div>
  );
}
