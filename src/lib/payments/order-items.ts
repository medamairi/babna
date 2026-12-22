import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { AddonKey } from "./plans";

/** What an order contains, in words: the invitation (first order) and its paid options. */
export function orderItems(
  o: { kind: "purchase" | "upgrade"; addons: AddonKey[]; requestedSlug: string | null },
  t: Dictionary["pricing"],
): { key: string; name: string; detail?: string }[] {
  return [
    ...(o.kind === "purchase" ? [{ key: "invitation", name: t.planName }] : []),
    ...o.addons.map((k) => ({
      key: k,
      name: t.addons[k].name,
      detail: k === "custom_link" ? (o.requestedSlug ?? undefined) : undefined,
    })),
  ];
}
