"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LOCAL_DRAFT_KEY, type EditorDraft } from "@/lib/invitations/draft";
import { importLocalDraft } from "@/lib/invitations/local-photos";
import { DRAFT, moveWanted, writeWanted } from "@/lib/payments/wanted";
import { getTemplate } from "@/lib/templates";
import { InvitationEditor } from "./InvitationEditor";

interface Props {
  locale: Locale;
  t: Dictionary["editor"];
  tInvitation: Dictionary["invitation"];
  tPricing: Dictionary["pricing"];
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

/**
 * One import per page: the effect can run again before the import ends (new props after sign-in, React's double
 * run in development), and each run would create another invitation and upload the photos again.
 */
let importing: ReturnType<typeof importLocalDraft> | null = null;

/** Editor before an account exists: resume the draft kept in this browser. */
export function LocalDraftEditor({ locale, t, tInvitation, tPricing, fallback, fresh, autoImport, signedIn }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<EditorDraft | null>(null);

  useEffect(() => {
    const local = readLocal();
    if (autoImport && local) {
      importing ??= importLocalDraft(local);
      void importing.then((res) => {
        if (res.ok) {
          try {
            localStorage.removeItem(LOCAL_DRAFT_KEY);
          } catch {}
          importing = null; // the browser draft is gone, so no later run imports it again
          moveWanted(DRAFT, res.data.id);
          router.replace(`/${locale}/compte/invitations/${res.data.id}`);
        } else {
          importing = null; // let a later try start again
          setDraft(local);
        }
      });
      return;
    }
    // Resume an unfinished draft unless the visitor just chose another template.
    const resume = local && (!fresh || local.templateCode === fallback.templateCode);
    if (!resume) writeWanted(DRAFT, {}); // another couple's link must not follow a new invitation
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setDraft(resume ? local : fallback);
  }, [autoImport, fallback, fresh, locale, router]);

  if (!draft) return <div className="min-h-screen" aria-busy="true" />;
  return (
    <InvitationEditor
      locale={locale}
      t={t}
      tInvitation={tInvitation}
      tPricing={tPricing}
      initial={draft}
      mode={{ kind: "local" }}
      signedIn={signedIn}
    />
  );
}
