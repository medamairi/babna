/**
 * Paid options the host ticked in the editor, kept on this device until the order: nothing is bought before checkout,
 * so they stay out of the invitation's content. One entry per invitation, "draft" for the one without an account.
 */
export interface Wanted {
  /** Chosen link, e.g. "sarra-ali". */
  link?: string;
  /** The film of the opening. */
  video?: boolean;
}
const KEY = "babna:options";
export const DRAFT = "draft";

function all(): Record<string, Wanted> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, Wanted>) : {};
  } catch {
    return {};
  }
}

export const readWanted = (id: string): Wanted => all()[id] ?? {};

export function writeWanted(id: string, wanted: Wanted) {
  const next = all();
  if (wanted.link === undefined && !wanted.video) delete next[id];
  else next[id] = wanted;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
}

/** The draft was saved in the account: its options follow it. */
export function moveWanted(from: string, to: string) {
  writeWanted(to, readWanted(from));
  writeWanted(from, {});
}
