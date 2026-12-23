import { formatDate, type Locale, SITE_TIME_ZONE } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { ChatMessage } from "@/lib/actions/orders";
import { fill } from "@/lib/site/url";

interface Props {
  messages: ChatMessage[];
  /** Whose side is "me": the customer on their order page, Babna on the admin page. */
  viewer: "customer" | "admin";
  reference: string;
  amount: string;
  liveUrl: string | null;
  locale: Locale;
  t: Dictionary["orders"]["chat"];
}

/** The messages of one order, oldest first. Site lines are centred, people's messages are bubbles. */
export function ChatThread({ messages, viewer, reference, amount, liveUrl, locale, t }: Props) {
  const time = (iso: string) =>
    formatDate(new Date(iso), locale, { dateStyle: "short", timeStyle: "short", hourCycle: "h23", timeZone: SITE_TIME_ZONE });
  return (
    <ol className="space-y-3">
      {messages.map((m) => {
        if (m.sender === "system") {
          const label = m.event ? t.events[m.event as keyof typeof t.events] : null;
          if (!label) return null;
          return (
            <li key={m.id} className="text-center text-xs text-nuit/60">
              <span className="inline-block rounded-full bg-nuit/5 px-3 py-1">
                {fill(label, { ref: reference, amount })}
                {m.event === "rejected" && m.body && <> {m.body}</>}
                {m.event === "paid" && liveUrl && (
                  <>
                    {" "}
                    <a href={liveUrl} target="_blank" rel="noopener" className="font-medium text-bleu">
                      {t.seeInvitation}
                    </a>
                  </>
                )}
              </span>
              <span className="mt-1 block text-[11px] text-nuit/40">{time(m.createdAt)}</span>
            </li>
          );
        }
        const mine = m.sender === viewer;
        const who = mine ? t.you : m.sender === "admin" ? t.babna : t.customer;
        return (
          <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "rounded-ee-sm bg-bleu text-on-accent" : "rounded-es-sm bg-surface text-nuit"}`}>
              <p className={`text-[11px] font-medium ${mine ? "text-on-accent/70" : "text-nuit/50"}`}>
                {who} · {time(m.createdAt)}
              </p>
              {m.event === "proof" && <p className="mt-1 font-medium">{t.proof}</p>}
              {m.fileUrl &&
                (m.fileMime === "application/pdf" ? (
                  <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline">
                    PDF · {t.openFile}
                  </a>
                ) : (
                  <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                    <img src={m.fileUrl} alt={t.proof} className="max-h-64 rounded-xl object-contain" />
                  </a>
                ))}
              {m.body && <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
