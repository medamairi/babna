/** Public base URL of the site (no trailing slash). */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Public link of an invitation. */
export const invitationUrl = (slug: string) => `${siteUrl()}/${slug}`;

/** Replaces {name} placeholders in a message string. */
export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
