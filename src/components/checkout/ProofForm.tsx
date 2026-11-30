"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitProof } from "@/lib/actions/orders";
import { PROOF_MAX_BYTES } from "@/lib/payments/proof";
import type { ManualMethod } from "@/lib/payments/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function ProofForm({ reference, methods, t }: { reference: string; methods: ManualMethod[]; t: Dictionary["orders"] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const all: ManualMethod[] = methods.length ? methods : ["flouci", "d17", "transfer"];
  const err = (k: string) => (t.errors as Record<string, string>)[k] ?? t.errors.server;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (file instanceof File && file.size > PROOF_MAX_BYTES) return setError(err("file_too_large"));
    if (!String(fd.get("txRef") ?? "").trim() && !(file instanceof File && file.size > 0)) return setError(err("proof_required"));
    start(async () => {
      const r = await submitProof(fd);
      if (r.ok) router.refresh();
      else setError(err(r.error));
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="reference" value={reference} />
      <fieldset>
        <legend className="text-sm font-medium">{t.method}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {all.map((m, i) => (
            <label key={m} className="flex cursor-pointer items-center gap-2 rounded-full border border-nuit/15 bg-white px-4 py-2 text-sm has-[:checked]:border-bleu has-[:checked]:bg-ciel/30">
              <input type="radio" name="method" value={m} defaultChecked={i === 0} className="accent-bleu" />
              {t.methods[m]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="txRef" className="text-sm font-medium">
          {t.txRef}
        </label>
        <input id="txRef" name="txRef" dir="ltr" maxLength={120} autoComplete="off" className="mt-1 block w-full rounded-xl border border-nuit/15 bg-white px-3 py-2" />
        <p className="mt-1 text-xs text-nuit/60">{t.txRefHint}</p>
      </div>
      <div>
        <label htmlFor="file" className="text-sm font-medium">
          {t.file}
        </label>
        <input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="mt-1 block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-nuit file:px-4 file:py-2 file:text-white" />
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <button disabled={pending} className="rounded-full bg-bleu px-6 py-3 font-medium text-white hover:bg-nuit disabled:opacity-60">
        {t.send}
      </button>
    </form>
  );
}
