import { notFound, redirect } from "next/navigation";
import { VideoStudio } from "@/components/video/VideoStudio";
import { getOpeningVideo } from "@/lib/actions/videos";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { fill } from "@/lib/site/url";
import { VIDEO_DAYS } from "@/lib/video/opening-video";

export default async function VideoPage({ params }: PageProps<"/[locale]/compte/invitations/[id]/video">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const res = await getOpeningVideo(id);
  if (!res.ok) {
    if (res.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/invitations/${id}/video`);
    notFound();
  }
  const { paid, live, available, languages, video, slug } = res.data;
  if (!paid) redirect(`/${locale}/compte/invitations/${id}/paiement`);
  const { video: t } = await getDictionary(locale);
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{t.title}</h2>
      <p className="mt-2 max-w-2xl text-nuit/70">{t.subtitle}</p>
      {!live || !available ? (
        <p className="card-soft mt-8 p-6">{live ? t.off : t.notLive}</p>
      ) : (
        <VideoStudio
          key={`${video?.id}-${video?.status}`}
          invitationId={id}
          slug={slug}
          languages={languages}
          defaultLang={video?.lang ?? (languages.includes(locale as "fr") ? (locale as "fr" | "ar") : languages[0])}
          video={video}
          keep={fill(t.keep, { n: formatNumber(VIDEO_DAYS, locale) })}
          t={t}
        />
      )}
    </div>
  );
}
