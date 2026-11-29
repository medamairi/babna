import "server-only";
import { getDemoInvitation, type PublishedInvitation } from "./demo";

/**
 * Reads the published version of an invitation. M0 serves the demo invitations only;
 * M4 adds the Supabase read of the latest `invitation_versions` row (never `content_draft`).
 */
export async function getPublishedInvitation(slug: string): Promise<PublishedInvitation | undefined> {
  return getDemoInvitation(slug);
}

export async function getPublishedVersion(slug: string): Promise<number | undefined> {
  return (await getPublishedInvitation(slug))?.version;
}
