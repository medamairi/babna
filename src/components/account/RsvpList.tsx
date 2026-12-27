"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteRsvp } from "@/lib/actions/rsvp";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { RsvpRow } from "@/lib/rsvp";

type Row = RsvpRow & { when: string; changed: boolean };

/** Replies of one invitation, newest first. The host can remove spam or duplicates. */
export function RsvpList(props: {
  invitationId: string;
  locale: Locale;
  t: Dictionary["rsvps"];
  ceremonies: Record<string, string>;
  rows: Row[];
}) {
  const { t, locale } = props;
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | undefined>();
  const [failed, setFailed] = useState<string | undefined>();
  const [pending, start] = useTransition();
  const multi = Object.keys(props.ceremonies).length > 1;

  function remove(id: string) {
    start(async () => {
      const res = await deleteRsvp(props.invitationId, id);
      setConfirming(undefined);
      if (!res.ok) return setFailed(id);
      setFailed(undefined);
      router.refresh();
    });
  }

  return (
    <ul className="grid gap-3">
      {props.rows.map((r) => (
        <li key={r.id} className="card-soft flex flex-wrap items-start gap-x-4 gap-y-2 p-5">
          <span
            aria-hidden
            className={`mt-1.5 size-2.5 shrink-0 rounded-full ${r.status === "yes" ? "bg-[var(--lagune)]" : "bg-nuit/25"}`}
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {r.name}{" "}
              <span className="text-sm font-normal text-nuit/60">
                · {t.status[r.status]}
                {r.status === "yes" && ` · ${formatNumber(r.seats, locale)} ${t.seats.toLowerCase()}`}
              </span>
            </p>
            {multi && r.status === "yes" && (
              <p className="text-sm text-nuit/60">
                {r.ceremonyIds.length
                  ? r.ceremonyIds.map((c) => props.ceremonies[c] ?? c).join(" · ")
                  : t.allCeremonies}
              </p>
            )}
            {r.message && <p className="mt-2 whitespace-pre-line text-nuit/80 italic">« {r.message} »</p>}
            <p className="mt-2 text-xs text-nuit/45">
              {r.when}
              {r.changed && ` · ${t.changed}`}
            </p>
            {failed === r.id && <p className="mt-1 text-xs text-red-700">{t.deleteError}</p>}
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => (confirming === r.id ? remove(r.id) : setConfirming(r.id))}
            onBlur={() => setConfirming((c) => (c === r.id ? undefined : c))}
            className={`text-sm ${confirming === r.id ? "font-semibold text-red-700" : "text-nuit/50 hover:text-nuit"}`}
          >
            {confirming === r.id ? t.deleteConfirm : t.delete}
          </button>
        </li>
      ))}
    </ul>
  );
}
