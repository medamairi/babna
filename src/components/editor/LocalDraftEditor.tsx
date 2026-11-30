"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createInvitation } from "@/lib/actions/invitations";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LOCAL_DRAFT_KEY, type EditorDraft } from "@/lib/invitations/draft";
import { getTemplate } from "@/lib/templates";
import { InvitationEditor } from "./InvitationEditor";

interface Props {
  locale: Locale;
  t: Dictionary["editor"];
  tInvitation: Dictionary["invitation"];
  fallback: EditorDraft;
  /** The visitor picked a template in the catalogue: start fresh instead of resuming. */
  fresh: boolean;
  /** Just signed in from the editor: move the browser draft into the account. */
  autoImport: boolean;
  signedIn: boolean;
}

function readLocal(): EditorDraft | null {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as EditorDraft;
    return d?.content?.eventType && getTemplate(d.templateCode) ? d : null;
  } catch {
    return null;
  }
}

/** Editor before an account exists: resume the draft kept in this browser. */
export function LocalDraftEditor({ locale, t, tInvitation, fallback, fresh, autoImport, signedIn }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<EditorDraft | null>(null);

  useEffect(() => {
    const local = readLocal();
    if (autoImport && local) {
      void createInvitation(local).then((res) => {
        if (res.ok) {
          try {
            localStorage.removeItem(LOCAL_DRAFT_KEY);
          } catch {}
          router.replace(`/${locale}/compte/invitations/${res.data.id}`);
        } else setDraft(local);
      });
      return;
    }
    // Resume an unfinished draft unless the visitor just chose another template.
    const resume = local && (!fresh || local.templateCode === fallback.templateCode);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setDraft(resume ? local : fallback);
  }, [autoImport, fallback, fresh, locale, router]);

  if (!draft) return <div className="min-h-[60vh]" aria-busy="true" />;
  return (
    <InvitationEditor
      locale={locale}
      t={t}
      tInvitation={tInvitation}
      initial={draft}
      mode={{ kind: "local" }}
      signedIn={signedIn}
    />
  );
}
