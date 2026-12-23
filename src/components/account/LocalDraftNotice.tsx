"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { LOCAL_DRAFT_KEY } from "@/lib/invitations/draft";

/** Offer to move an invitation started before sign-in into the account. */
export function LocalDraftNotice({ locale, text, action }: { locale: Locale; text: string; action: string }) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setHas(Boolean(localStorage.getItem(LOCAL_DRAFT_KEY)));
    } catch {}
  }, []);
  if (!has) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ecume p-4 text-sm">
      <span>{text}</span>
      <Link href={`/${locale}/creer?import=1`} className="rounded-full bg-bleu px-4 py-2 font-medium text-on-accent">
        {action}
      </Link>
    </div>
  );
}
