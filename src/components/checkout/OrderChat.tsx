"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ChatThread } from "@/components/chat/ChatThread";
import { postOrderMessage, type ChatMessage } from "@/lib/actions/orders";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PROOF_MAX_BYTES } from "@/lib/payments/proof";
import { lightenProof } from "@/lib/payments/proof-image";
import type { ManualMethod } from "@/lib/payments/types";

interface Props {
  reference: string;
  amount: string;
  liveUrl: string | null;
  messages: ChatMessage[];
  /** The order waits for payment: a file sent here is the payment proof. */
  canPay: boolean;
  methods: ManualMethod[];
  contact: { whatsapp: string | null; messenger: string | null };
  locale: Locale;
  t: Dictionary["orders"];
}

/** Customer side of the order chat: payment proof, questions and Babna's answers in one place. */
export function OrderChat({ reference, amount, liveUrl, messages, canPay, methods, contact, locale, t }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Only the methods Babna has set up (server env). Bank transfer is the fallback, never a method without a number.
  const all: ManualMethod[] = methods.length ? methods : ["transfer"];
  const wallets = all.filter((m) => m !== "transfer");
  const c = t.chat;
  const err = (k: string) => (t.errors as Record<string, string>)[k] ?? t.errors.server;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("file");
    if (!String(fd.get("body") ?? "").trim() && !file) return setError(err("empty_message"));
    start(async () => {
      if (file) {
        const light = await lightenProof(file);
        if (light.size > PROOF_MAX_BYTES) return setError(err("file_too_large"));
        fd.set("file", light);
      }
      // A request that never reaches the action (connection lost, page older than the last release) rejects.
      // Uncaught, it would replace the whole page with Next's "This page couldn't load".
      const r = await postOrderMessage(fd).catch(() => null);
      if (!r) setError(err("send_failed"));
      else if (r.ok) {
        form.current?.reset();
        setFile(null);
        router.refresh();
      } else setError(err(r.error));
    });
  }

  return (
    <section className="rounded-2xl bg-ciel/20 p-4 sm:p-6 print:hidden">
      <h3 className="font-display text-xl font-semibold">{c.title}</h3>
      <p className="mt-1 text-sm text-nuit/70">{c.intro}</p>
      {canPay && (
        <p className="mt-1 text-xs text-nuit/60">
          {wallets.length > 0 && `${c.delaysWallet.replace("{methods}", wallets.map((m) => t.methods[m]).join(", "))} `}
          {all.includes("transfer") && c.delays}
        </p>
      )}

      <div className="mt-5">
        <ChatThread messages={messages} viewer="customer" reference={reference} amount={amount} liveUrl={liveUrl} locale={locale} t={c} />
      </div>

      <form ref={form} onSubmit={onSubmit} className="mt-5 space-y-3">
        <input type="hidden" name="reference" value={reference} />
        <label htmlFor="chat-body" className="sr-only">
          {c.placeholder}
        </label>
        <textarea
          id="chat-body"
          name="body"
          rows={2}
          maxLength={2000}
          placeholder={c.placeholder}
          className="block w-full resize-y rounded-xl border border-nuit/15 bg-surface px-3 py-2"
        />

        {canPay && !file && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-nuit/15 bg-surface px-4 py-2 text-sm font-medium hover:border-bleu">
            {c.attach}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
        {canPay && !file && <p className="text-xs text-nuit/60">{c.attachHint}</p>}

        {canPay && file && (
          <div className="space-y-3 rounded-xl bg-surface p-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate" dir="ltr">
                {file.name}
              </span>
              <button type="button" onClick={() => setFile(null)} className="shrink-0 text-nuit/60 underline">
                {c.removeFile}
              </button>
            </div>
            {all.length === 1 ? (
              <input type="hidden" name="method" value={all[0]} />
            ) : (
              <fieldset>
                <legend className="text-sm font-medium">{c.paidWith}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {all.map((m, i) => (
                    <label
                      key={m}
                      className="flex cursor-pointer items-center gap-2 rounded-full border border-nuit/15 px-4 py-2 text-sm has-[:checked]:border-bleu has-[:checked]:bg-ciel/30"
                    >
                      <input type="radio" name="method" value={m} defaultChecked={i === 0} className="accent-bleu" />
                      {t.methods[m]}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div>
              <label htmlFor="chat-tx" className="text-sm font-medium">
                {c.txRef}
              </label>
              <input
                id="chat-tx"
                name="txRef"
                dir="ltr"
                maxLength={120}
                autoComplete="off"
                className="mt-1 block w-full rounded-xl border border-nuit/15 px-3 py-2"
              />
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <button
          disabled={pending}
          className="rounded-full bg-bleu px-6 py-2.5 font-medium text-on-accent hover:bg-nuit disabled:opacity-60"
        >
          {c.send}
        </button>
      </form>

      {(contact.whatsapp || contact.messenger) && (
        <div className="mt-6 border-t border-nuit/10 pt-4">
          <p className="text-sm text-nuit/70">{c.contactTitle}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {contact.whatsapp && (
              <a
                href={contact.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-nuit/15 bg-surface px-4 py-2 text-sm font-medium"
              >
                {c.whatsapp}
              </a>
            )}
            {contact.messenger && (
              <a
                href={contact.messenger}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-nuit/15 bg-surface px-4 py-2 text-sm font-medium"
              >
                {c.messenger}
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
