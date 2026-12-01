export function StatusPill({ status, label }: { status: string; label: string }) {
  const tone =
    status === "paid"
      ? "bg-emerald-50 text-emerald-800"
      : status === "rejected"
        ? "bg-red-50 text-red-800"
        : status === "awaiting_confirmation"
          ? "bg-amber-50 text-amber-800"
          : "bg-nuit/5 text-nuit/70";
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone}`}>{label}</span>;
}
