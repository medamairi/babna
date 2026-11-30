export type ActionError = "not_configured" | "unauthenticated" | "invalid" | "not_found" | "server";
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError; message?: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: ActionError, message?: string): ActionResult<never> => ({ ok: false, error, message });
