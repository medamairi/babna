export type ActionError =
  | "not_configured"
  | "unauthenticated"
  | "forbidden"
  | "invalid"
  | "not_found"
  | "server"
  // Accounts
  | "exists"
  | "weak_password"
  // Checkout and payment
  | "invalid_promo"
  | "in_review"
  | "not_an_upgrade"
  | "proof_required"
  | "invalid_status"
  | "file_too_large"
  | "file_type"
  | "empty_message"
  // Publishing
  | "incomplete"
  | "not_live"
  | "plan_limit"
  // Guest RSVP
  | "rate_limited"
  | "full"
  | "verification";
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError; message?: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: ActionError, message?: string): ActionResult<never> => ({ ok: false, error, message });
