"use client";

import { useState } from "react";

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="shrink-0 rounded-full border border-nuit/15 bg-surface px-3 py-1 text-xs font-medium hover:border-bleu"
    >
      {copied ? done : label}
    </button>
  );
}
