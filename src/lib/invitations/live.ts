import "server-only";
import type { getServiceSupabase } from "@/lib/supabase/server";

type ServiceDb = NonNullable<ReturnType<typeof getServiceSupabase>>;
export interface LiveInvitation {
  id: string;
  slug: string;
  published_version: number;
}

/**
 * A live invitation by its link, or by a link it had before the host bought "Nom de lien personnalisé"
 * (`slug_aliases`), so links and QR codes already sent keep working.
 */
export async function findLiveInvitation(db: ServiceDb, slug: string): Promise<LiveInvitation | undefined> {
  const live = () => db.from("invitations").select("id, slug, published_version").eq("status", "live").gt("published_version", 0);
  const { data } = await live().eq("slug", slug).maybeSingle();
  if (data) return data as LiveInvitation;
  const { data: alias } = await db.from("slug_aliases").select("invitation_id").eq("slug", slug).maybeSingle();
  if (!alias) return undefined;
  const { data: renamed } = await live().eq("id", alias.invitation_id).maybeSingle();
  return (renamed as LiveInvitation) ?? undefined;
}
