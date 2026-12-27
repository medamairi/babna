import { notFound } from "next/navigation";
import { templateFontVars } from "@/app/i/fonts";
import { LocalDraftEditor } from "@/components/editor/LocalDraftEditor";
import type { EventTypeKey } from "@/lib/content/schemas";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { newDraft } from "@/lib/invitations/draft";
import { getUser } from "@/lib/supabase/server";
import { DEFAULT_TEMPLATE_CODE } from "@/lib/templates";

export const metadata = { robots: { index: false } };

export default async function CreatePage({ params, searchParams }: PageProps<"/[locale]/creer">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const template = typeof sp.modele === "string" ? sp.modele : DEFAULT_TEMPLATE_CODE;
  const type = typeof sp.type === "string" ? (sp.type as EventTypeKey) : undefined;
  const [t, user] = await Promise.all([getDictionary(locale), getUser()]);
  return (
    <div className={templateFontVars}>
      <LocalDraftEditor
        locale={locale}
        t={t.editor}
        tInvitation={t.invitation}
        tPricing={t.pricing}
        fallback={newDraft(template, type)}
        fresh={typeof sp.modele === "string"}
        autoImport={sp.import === "1" && Boolean(user)}
        signedIn={Boolean(user)}
      />
    </div>
  );
}
