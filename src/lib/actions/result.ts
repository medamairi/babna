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
  | "already_owned"
  | "nothing_to_buy"
  | "invalid_option"
  | "invalid_slug"
  | "slug_taken"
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
  | "verification"
  // Opening video
  | "not_paid"
  | "in_progress";
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError; message?: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: ActionError, message?: string): ActionResult<never> => ({ ok: false, error, message });
