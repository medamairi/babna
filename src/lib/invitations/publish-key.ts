import type { InvitationContent } from "@/lib/content/schemas";

/** Same JSON whatever the key order (Postgres jsonb reorders keys), so drafts and versions compare. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Identity of what guests would see: design plus content. Equal keys mean nothing to publish. */
export function publishKey(d: { templateCode: string; paletteIndex: number; content: InvitationContent }): string {
  return stable({ t: d.templateCode, p: d.paletteIndex, c: d.content });
}
