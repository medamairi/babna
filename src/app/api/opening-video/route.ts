import { z } from "zod";
import { emailProvider } from "@/lib/email/provider";
import { invitationUrl, siteUrl } from "@/lib/site/url";
import { getServiceSupabase } from "@/lib/supabase/server";
import { checkVideoJobKey, VIDEO_BUCKET, VIDEO_DAYS } from "@/lib/video/opening-video";

const body = z.discriminatedUnion("event", [
  z.object({ event: z.literal("start"), job: z.uuid(), key: z.string().max(128) }),
  z.object({ event: z.literal("done"), job: z.uuid(), key: z.string().max(128), seconds: z.number().min(1).max(60) }),
  z.object({ event: z.literal("failed"), job: z.uuid(), key: z.string().max(128), error: z.string().max(500) }),
]);

const no = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Called by the filming job (.github/workflows/opening-video.yml), never by a browser:
 *   start  -> the address to film and a one-time link to upload the MP4
 *   done   -> the film is ready; older films are removed and the customer gets an e-mail
 *   failed -> the customer can ask again; Babna gets an e-mail
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return no(400, "invalid");
  const b = parsed.data;
  const db = getServiceSupabase();
  if (!db) return no(503, "not_configured");
  if (!(await checkVideoJobKey(b.job, b.key))) return no(403, "forbidden");
  const files = db.storage.from(VIDEO_BUCKET);

  if (b.event === "start") {
    const { data: row } = await db
      .from("opening_videos")
      .update({ status: "rendering" })
      .eq("id", b.job)
      .in("status", ["queued", "rendering"]) // a job re-run by hand on GitHub starts again
      .select("id, lang, invitation_id, invitations ( slug )")
      .maybeSingle();
    if (!row) return no(409, "not_queued");
    const { slug } = row.invitations as unknown as { slug: string };
    const key = `${row.invitation_id}/${row.id}.mp4`;
    const up = await files.createSignedUploadUrl(key, { upsert: true });
    if (up.error) return no(500, "storage");
    return Response.json({ url: `${invitationUrl(slug)}?lang=${row.lang}`, upload: up.data.signedUrl });
  }

  const { data: row } = await db
    .from("opening_videos")
    .select("id, invitation_id, invitations ( owner_id )")
    .eq("id", b.job)
    // a job can fail before its start, while its tools are installed
    .in("status", b.event === "failed" ? ["queued", "rendering"] : ["rendering"])
    .maybeSingle();
  if (!row) return no(409, "not_rendering");
  const finished_at = new Date().toISOString();

  if (b.event === "failed") {
    await db.from("opening_videos").update({ status: "failed", error: b.error, finished_at }).eq("id", row.id);
    const to = process.env.ADMIN_ALERT_EMAIL?.trim();
    if (to)
      await emailProvider()
        .send({
          to,
          subject: "Babna · une vidéo d'ouverture a échoué",
          text: `Invitation ${row.invitation_id} : ${b.error}\n\nLe client peut la redemander depuis son espace.`,
          html: `<p>Une vidéo d'ouverture a échoué. Le client peut la redemander depuis son espace.</p><p>Invitation ${row.invitation_id}. Détail dans GitHub &gt; Actions &gt; Opening video.</p>`,
        })
        .catch((e) => console.error("[opening-video]", e));
    return Response.json({ ok: true });
  }

  const storage_key = `${row.invitation_id}/${row.id}.mp4`;
  const { data: there } = await files.exists(storage_key);
  if (!there) return no(409, "no_file");
  await db.from("opening_videos").update({ status: "ready", storage_key, seconds: b.seconds, finished_at }).eq("id", row.id);

  // Free storage: only the latest film of each invitation is kept, and none longer than VIDEO_DAYS.
  const old = new Date(Date.now() - VIDEO_DAYS * 86_400_000).toISOString();
  const { data: stale } = await db
    .from("opening_videos")
    .select("id, storage_key")
    .not("storage_key", "is", null)
    .neq("id", row.id)
    .or(`invitation_id.eq.${row.invitation_id},created_at.lt.${old}`)
    .limit(100);
  if (stale?.length) {
    const gone = await files.remove(stale.map((s) => s.storage_key as string));
    if (!gone.error) await db.from("opening_videos").update({ storage_key: null }).in("id", stale.map((s) => s.id));
  }

  const { owner_id } = row.invitations as unknown as { owner_id: string };
  await tellCustomer(owner_id, row.invitation_id as string).catch((e) => console.error("[opening-video]", e));
  return Response.json({ ok: true });

  async function tellCustomer(owner: string, invitation: string) {
    const [{ data: user }, { data: profile }] = await Promise.all([
      db!.auth.admin.getUserById(owner),
      db!.from("profiles").select("locale").eq("user_id", owner).maybeSingle(),
    ]);
    const to = user.user?.email;
    if (!to) return;
    const ar = profile?.locale === "ar";
    const link = `${siteUrl()}/${ar ? "ar" : "fr"}/compte/invitations/${invitation}/video`;
    const [subject, line, action] = ar
      ? ["فيديو Save the date جاهز", "فيديو Save the date الخاص بدعوتكم جاهز للتحميل.", "تحميل الفيديو"]
      : ["Votre vidéo Save the date est prête", "La vidéo Save the date de votre invitation est prête à télécharger.", "Télécharger la vidéo"];
    await emailProvider().send({
      to,
      subject: `Babna · ${subject}`,
      text: `${line}\n\n${link}`,
      html: `<div dir="${ar ? "rtl" : "ltr"}"><p>${line}</p><p><a href="${link}">${action}</a></p></div>`,
    });
  }
}
