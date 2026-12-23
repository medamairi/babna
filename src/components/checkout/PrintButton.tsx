"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full border border-nuit/15 bg-surface px-5 py-2.5 text-sm font-medium">
      {label}
    </button>
  );
}
