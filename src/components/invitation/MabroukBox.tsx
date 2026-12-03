"use client";

import { useState } from "react";
import { mabroukLink } from "@/lib/whatsapp";

/** F-GST-03: the guest writes a message and sends it to the host on WhatsApp (free wa.me link). */
export function MabroukBox(props: {
  hostPhone: string;
  title: string;
  placeholder: string;
  sendLabel: string;
  nameLabel: string;
  eyebrow: string;
}) {
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const href = message.trim() ? mabroukLink(props.hostPhone, message, name || undefined) : undefined;
  const line =
    "w-full border-0 border-b border-[var(--inv-ink)]/30 bg-transparent py-3 text-center outline-none placeholder:text-[var(--inv-ink)]/45 focus:border-[var(--inv-deep)]";
  return (
    <section id="mabrouk" className="inv-scene text-center" aria-labelledby="mabrouk-title">
      <p data-rv className="inv-eyebrow">
        {props.eyebrow}
      </p>
      <h2 id="mabrouk-title" data-rv className="inv-d1 inv-h2 mt-4">
        {props.title}
      </h2>
      <textarea
        data-rv
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={props.placeholder}
        aria-label={props.title}
        rows={2}
        maxLength={600}
        className={`inv-d2 mt-8 resize-none text-2xl italic [font-family:var(--inv-heading)] ${line}`}
      />
      <input
        data-rv
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={props.nameLabel}
        aria-label={props.nameLabel}
        className={`inv-d2 mt-2 text-base ${line}`}
        maxLength={80}
      />
      <a
        data-rv
        href={href}
        aria-disabled={!href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inv-d3 inv-pill inv-pill-solid mt-8 ${href ? "" : "pointer-events-none opacity-50"}`}
      >
        {props.sendLabel}
      </a>
    </section>
  );
}
