"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChatThread } from "@/components/chat/ChatThread";
import { adminPostOrderMessage, confirmOrder, rejectOrder, type AdminOrder } from "@/lib/actions/orders";
import { formatDate, formatNumber, type Locale, SITE_TIME_ZONE } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CONFIRMATION_ALERT_MS, formatTnd } from "@/lib/payments/order-state";
import { fill } from "@/lib/site/url";
import { normalisePhone } from "@/lib/whatsapp";
import { StatusPill } from "@/components/checkout/StatusPill";

interface Props {
  order: AdminOrder;
  locale: Locale;
  liveUrl: string;
  items: { key: string; name: string; detail?: string }[];
  t: Dictionary["admin"];
  tOrders: Dictionary["orders"];
}

/** WhatsApp text that matches where the order stands: the live link once paid, the reason once refused. */
function whatsappText(o: AdminOrder, liveUrl: string, t: Dictionary["admin"]["chat"]) {
  if (o.status === "paid") return fill(t.waPaidText, { ref: o.reference, link: liveUrl });
  if (o.status === "rejected") return fill(t.waRejectedText, { ref: o.reference, reason: o.adminNote ?? "" });
  return fill(t.waOtherText, { ref: o.reference });
}

export function AdminOrderCard({ order: o, locale, liveUrl, items, t, tOrders }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [slug, setSlug] = useState(o.requestedSlug ?? "");
  const [reply, setReply] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const err = (k: string) => (t.errors as Record<string, string>)[k] ?? t.errors.server;
  const waitedMs = o.waitedMs;
  const late = o.status === "awaiting_confirmation" && waitedMs > CONFIRMATION_ALERT_MS;
  const phone = o.customer.phone || o.hostWhatsapp;
  const decidable = o.status === "awaiting_confirmation" || o.status === "pending";
  // The server only refuses a payment that a customer has declared (proof or transaction number).
  const rejectable = o.status === "awaiting_confirmation";
  const waLabel = o.status === "paid" ? t.chat.waPaid : o.status === "rejected" ? t.chat.waRejected : t.chat.waOther;

  function send() {
    setMsg(null);
    start(async () => {
      const r = await adminPostOrderMessage({ orderId: o.id, body: reply });
      if (r.ok) {
        setReply("");
        router.refresh();
      } else setMsg({ ok: false, text: err(r.error) });
    });
  }

  function act(kind: "confirm" | "reject") {
    setMsg(null);
    start(async () => {
      const r = kind === "confirm" ? await confirmOrder({ orderId: o.id, note, slug: slug && slug !== o.requestedSlug ? slug : undefined }) : await rejectOrder({ orderId: o.id, note });
      if (r.ok) {
        setMsg({ ok: true, text: kind === "confirm" ? t.confirmed : t.rejectedDone });
        router.refresh();
      } else setMsg({ ok: false, text: err(r.error) });
    });
  }

  return (
    <article className={`grid gap-5 rounded-2xl bg-surface p-5 md:grid-cols-[200px_1fr] ${late ? "ring-2 ring-amber-400" : ""}`}>
      <div>
        <p className="text-xs font-medium text-nuit/60">{t.proof}</p>
        {o.payment?.proofUrl ? (
          <a href={o.payment.proofUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block">
            {o.payment.proofMime === "application/pdf" ? (
              <span className="flex h-40 items-center justify-center rounded-xl bg-nuit/5 text-sm">PDF ↗</span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
              <img src={o.payment.proofUrl} alt={t.proof} className="h-48 w-full rounded-xl object-cover object-top" />
            )}
          </a>
        ) : (
          <p className="mt-1 flex h-40 items-center justify-center rounded-xl bg-nuit/5 text-sm text-nuit/50">{t.noProof}</p>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span dir="ltr" className="font-mono text-lg font-semibold">{o.reference}</span>
          <StatusPill status={o.status} label={tOrders.status[o.status]} />
          <span className="text-lg font-semibold">{formatTnd(o.amount, locale)}</span>
          <span className="text-sm text-nuit/60">
            {items.map((i) => i.name).join(" + ")}
            {o.kind === "upgrade" && ` · ${tOrders.kind.upgrade}`}
          </span>
          {late && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">{t.late}</span>}
          {o.awaitingReply && <span className="rounded-full bg-bleu/10 px-3 py-1 text-xs font-medium text-bleu">{t.chat.awaitingReply}</span>}
        </div>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div>
            <dt className="inline text-nuit/60">{t.customer} : </dt>
            <dd className="inline">{[o.customer.name, o.customer.email].filter(Boolean).join(" · ") || "—"}</dd>
          </div>
          <div>
            <dt className="inline text-nuit/60">{t.invitation} : </dt>
            <dd className="inline">
              <a href={liveUrl} target="_blank" rel="noopener" className="text-bleu">
                {o.invitation.title || o.invitation.slug}
              </a>
            </dd>
          </div>
          <div>
            <dt className="inline text-nuit/60">{t.txRef} : </dt>
            <dd className="inline">
              {o.payment ? `${tOrders.methods[o.payment.method as "d17"] ?? o.payment.method} · ` : ""}
              <span dir="ltr" className="font-mono">{o.payment?.ref ?? "—"}</span>
            </dd>
          </div>
          {o.proofUploadedAt && (
            <div>
              <dt className="inline text-nuit/60">{t.waitingFor} : </dt>
              <dd className="inline">
                {formatDate(new Date(o.proofUploadedAt), locale, { dateStyle: "short", timeStyle: "short", hourCycle: "h23", timeZone: SITE_TIME_ZONE })} (
                {t.minutes.replace("{n}", formatNumber(Math.floor(waitedMs / 60000), locale))})
              </dd>
            </div>
          )}
        </dl>
        {o.adminNote && <p className="text-sm text-nuit/70">“{o.adminNote}”</p>}
        {o.requestedSlug && !decidable && (
          <p className="text-sm">
            <span className="text-nuit/60">{t.requestedLink} : </span>
            <span dir="ltr" className="font-mono">{o.requestedSlug}</span>
          </p>
        )}
        {decidable && (
          <div className="flex flex-wrap items-end gap-3">
            {o.requestedSlug && (
              <label className="w-full text-sm">
                <span className="text-nuit/60">{t.requestedLinkHint}</span>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  maxLength={48}
                  dir="ltr"
                  className="mt-1 block w-full rounded-xl border border-nuit/15 px-3 py-2 font-mono"
                />
              </label>
            )}
            <label className="min-w-56 flex-1 text-sm">
              <span className="text-nuit/60">{t.note}</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="mt-1 block w-full rounded-xl border border-nuit/15 px-3 py-2" />
            </label>
            <button type="button" disabled={pending} onClick={() => act("confirm")} className="rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-medium text-on-accent disabled:opacity-60">
              {t.confirm}
            </button>
            {rejectable && (
              <button type="button" disabled={pending || !note.trim()} onClick={() => act("reject")} className="rounded-full border border-red-300 px-5 py-2.5 text-sm font-medium text-red-800 disabled:opacity-50">
                {t.reject}
              </button>
            )}
          </div>
        )}
        {phone && (
          <a
            href={`https://wa.me/${normalisePhone(phone)}?text=${encodeURIComponent(whatsappText(o, liveUrl, t.chat))}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-block rounded-full px-4 py-2.5 text-sm ${o.status === "paid" ? "bg-emerald-700 font-medium text-on-accent" : "border border-nuit/15"}`}
          >
            {waLabel}
          </a>
        )}
        <details open={o.awaitingReply} className="rounded-xl bg-nuit/[0.03] p-3">
          <summary className="cursor-pointer text-sm font-medium">
            {t.chat.title} ({formatNumber(o.messages.filter((m) => m.sender !== "system").length, locale)})
          </summary>
          <div className="mt-3">
            <ChatThread
              messages={o.messages}
              viewer="admin"
              reference={o.reference}
              amount={formatTnd(o.amount, locale)}
              liveUrl={o.status === "paid" ? liveUrl : null}
              locale={locale}
              t={tOrders.chat}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="min-w-56 flex-1 text-sm">
              <span className="sr-only">{t.chat.reply}</span>
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                maxLength={2000}
                rows={2}
                placeholder={t.chat.reply}
                className="block w-full rounded-xl border border-nuit/15 bg-surface px-3 py-2"
              />
            </label>
            <button type="button" disabled={pending || !reply.trim()} onClick={send} className="rounded-full bg-bleu px-5 py-2.5 text-sm font-medium text-on-accent disabled:opacity-50">
              {t.chat.send}
            </button>
          </div>
        </details>
        {msg && (
          <p role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </article>
  );
}
