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
}) {
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const href = message.trim() ? mabroukLink(props.hostPhone, message, name || undefined) : undefined;
  return (
    <section className="mt-10 rounded-3xl p-6" style={{ background: "var(--inv-sky)" }} aria-labelledby="mabrouk">
      <h2 id="mabrouk" className="text-2xl [font-family:var(--inv-heading)]">
        {props.title}
      </h2>
      <label className="mt-4 block text-sm">
        {props.nameLabel}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2"
          maxLength={80}
        />
      </label>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={props.placeholder}
        aria-label={props.title}
        rows={3}
        maxLength={600}
        className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2"
      />
      <a
        href={href}
        aria-disabled={!href}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-3 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 font-medium text-[#08361b] ${href ? "" : "pointer-events-none opacity-50"}`}
      >
        {props.sendLabel}
      </a>
    </section>
  );
}
