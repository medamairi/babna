import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RsvpList } from "@/components/account/RsvpList";
import { getMyInvitationMeta } from "@/lib/actions/invitations";
import { listRsvps } from "@/lib/actions/rsvp";
import { formatDate, formatNumber, isLocale, pickText } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getPlan } from "@/lib/payments/plans";
import { rsvpTotals } from "@/lib/rsvp";
import { fill } from "@/lib/site/url";

/** Host's RSVP dashboard (F-GST-02): totals, totals per ceremony, every reply, export. */
export default async function RsvpPage({ params }: PageProps<"/[locale]/compte/invitations/[id]/reponses">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const [meta, list, dict] = await Promise.all([getMyInvitationMeta(id), listRsvps(id), getDictionary(locale)]);
  if (!meta.ok) {
    if (meta.error === "unauthenticated") redirect(`/${locale}/connexion?next=/${locale}/compte/invitations/${id}/reponses`);
    notFound();
  }
  const t = dict.rsvps;
  const inv = meta.data;
  const content = inv.published ?? inv.draft;
  const ceremonies = [...(content.ceremonies ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const rows = list.ok ? list.data : [];
  const totals = rsvpTotals(
    rows,
    ceremonies.map((c) => c.id),
  );
  const plan = getPlan(inv.planKey ?? "essentiel");
  const canExport = inv.planKey === "premium" || inv.planKey === "prestige";
  const live = inv.status === "live";
  const n = (v: number) => formatNumber(v, locale);
  const notice =
    content.eventType === "conference"
      ? t.conference
      : content.sections?.rsvp === false
        ? t.off
        : !live
          ? t.notLive
          : undefined;

  return (
    <div>
      <Link href={`/${locale}/compte`} className="text-sm font-medium text-bleu">
        <span aria-hidden className="inline-block rtl:rotate-180">
          ←
        </span>{" "}
        {t.back}
      </Link>
      <h2 className="mt-3 font-display text-2xl font-semibold">{t.title}</h2>
      <p className="mt-1 text-nuit/70">
        {inv.title} · {t.lead}
      </p>

      {notice && <p className="card-soft mt-6 p-5 text-sm text-nuit/80">{notice}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="card-soft p-6">
          <p className="text-sm text-nuit/60">{t.people}</p>
          <p className="mt-1 font-display text-5xl font-semibold text-bleu">{n(totals.people)}</p>
          <p className="mt-1 text-xs text-nuit/55">
            {plan?.guests ? fill(t.capacity, { n: n(plan.guests) }) : t.unlimited}
          </p>
        </div>
        {(
          [
            [t.yes, totals.yes],
            [t.no, totals.no],
            [t.replies, totals.replies],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="card-soft p-6">
            <p className="text-sm text-nuit/60">{label}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{n(value)}</p>
          </div>
        ))}
      </div>

      {ceremonies.length > 1 && (
        <section className="mt-6">
          <h3 className="text-sm font-semibold text-nuit/70">{t.perCeremony}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {ceremonies.map((c) => (
              <li key={c.id} className="rounded-full bg-white/80 px-4 py-2 text-sm shadow-sm">
                {pickText(c.title, locale)}{" "}
                <span className="text-nuit/50">
                  {formatDate(new Date(c.startsAt), locale, { day: "numeric", month: "short", timeZone: c.timezone })}
                </span>{" "}
                · <strong>{n(totals.perCeremony[c.id] ?? 0)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {canExport ? (
          <a href={`/${locale}/compte/invitations/${id}/reponses/export`} className="btn btn-primary" download>
            {t.export}
          </a>
        ) : (
          <p className="text-sm text-nuit/70">
            {t.exportLocked}{" "}
            <Link href={`/${locale}/compte/invitations/${id}/paiement`} className="font-medium text-bleu">
              {t.upgrade}
            </Link>
          </p>
        )}
        {live && (
          <a href={`/${inv.slug}`} target="_blank" rel="noopener" className="btn btn-quiet">
            {t.openLive}
          </a>
        )}
        <Link href={`/${locale}/compte/invitations/${id}/reponses`} className="btn btn-quiet" prefetch={false}>
          {t.refresh}
        </Link>
      </div>

      <div className="mt-8">
        {rows.length === 0 ? (
          <p className="card-soft p-8 text-center text-nuit/70">{t.empty}</p>
        ) : (
          <RsvpList
            invitationId={id}
            locale={locale}
            t={t}
            ceremonies={Object.fromEntries(ceremonies.map((c) => [c.id, pickText(c.title, locale)]))}
            rows={rows.map((r) => ({
              ...r,
              when: formatDate(new Date(r.updatedAt), locale, {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
                timeZone: "Africa/Tunis",
              }),
              changed: new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime() > 60_000,
            }))}
          />
        )}
      </div>
    </div>
  );
}
