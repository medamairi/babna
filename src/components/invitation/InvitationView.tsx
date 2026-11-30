import type { CSSProperties } from "react";
import { fontVar } from "@/app/i/fonts";
import { invitationTitle, type Ceremony, type InvitationContent } from "@/lib/content/schemas";
import { dirFor, formatDate, pickText, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { PublishedInvitation } from "@/lib/invitations/demo";
import { illustrationUrl, paletteVars, type TemplateDefinition } from "@/lib/templates";
import { MabroukBox } from "./MabroukBox";
import { OpeningGate } from "./OpeningGate";
import { VersionWatcher } from "./VersionWatcher";

interface Props {
  invitation: PublishedInvitation;
  template: TemplateDefinition;
  locale: Locale;
  t: Dictionary["invitation"];
  /** Editor preview: no opening gate, no version polling. */
  preview?: boolean;
}

export function InvitationView({ invitation, template, locale, t, preview = false }: Props) {
  const palette = template.palettes[invitation.paletteIndex] ?? template.palettes[0];
  const c = invitation.content;
  const headingFont = locale === "ar" ? fontVar(template.fonts.arabic) : fontVar(template.fonts.latin);
  const style = {
    ...paletteVars(palette),
    "--inv-heading": headingFont,
    "--inv-body": locale === "ar" ? fontVar(template.fonts.arabic) : "var(--font-plex, system-ui)",
  } as CSSProperties;
  const other = c.languages.find((l) => l !== locale);
  const illustration = illustrationUrl(template, invitation.paletteIndex);

  return (
    <div
      lang={locale}
      dir={dirFor(locale)}
      style={style}
      className="min-h-dvh bg-[var(--inv-light)] text-[var(--inv-ink)] [font-family:var(--inv-body)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- animated SVG scene: its CSS motion runs inside <img>, no JS */}
      <img
        src={illustration}
        alt=""
        aria-hidden
        fetchPriority="high"
        className="pointer-events-none fixed inset-0 h-dvh w-full object-cover"
      />
      {!preview && <VersionWatcher slug={invitation.slug} version={invitation.version} label={t.updated} />}
      {invitation.status === "draft" && <DraftWatermark label={t.draft} />}
      <OpeningGate
        bypass={preview}
        title={invitationTitle(c, locale)}
        chip={("families" in c && c.families && pickText(c.families, locale)) || undefined}
        openLabel={t.open}
        hint={t.openHint}
        skipLabel={t.skip}
        allow3D={invitation.plan === "prestige"}
        songUrl={c.song?.kind === "upload" ? c.song.url : undefined}
        songStart={c.song?.startAt ?? 0}
      >
        <article className="relative mx-auto max-w-xl px-5 pb-16 pt-[28dvh]">
          <header className="rounded-[2rem] border border-white/60 bg-white/75 px-6 pb-10 pt-8 text-center shadow-xl backdrop-blur-md">
            {other && (
              <a
                href={`?lang=${other}`}
                hrefLang={other}
                className="mb-8 inline-block rounded-full border border-current/20 px-3 py-1 text-sm"
              >
                {other === "ar" ? "العربية" : "Français"}
              </a>
            )}
            {"families" in c && c.families && <p className="text-sm opacity-75">{pickText(c.families, locale)}</p>}
            <h1
              className="mt-3 text-5xl leading-tight [font-family:var(--inv-heading)]"
              style={{ color: "var(--inv-deep)" }}
            >
              <Names content={c} locale={locale} />
            </h1>
            {c.message && <p className="mt-4 text-lg">{pickText(c.message, locale)}</p>}
          </header>

          {c.sections.programme && (
            <section className="mt-10 rounded-[2rem] bg-white/75 p-5 backdrop-blur-md" aria-labelledby="programme">
              <h2 id="programme" className="text-center text-2xl [font-family:var(--inv-heading)]">
                {t.ceremonies}
              </h2>
              <ol className="mt-6 space-y-4">
                {c.ceremonies.map((cer) => (
                  <CeremonyCard key={cer.id} ceremony={cer} locale={locale} t={t} title={invitationTitle(c, locale)} />
                ))}
              </ol>
            </section>
          )}

          {c.sections.rsvp && (
            <section className="mt-10 rounded-3xl bg-white/70 p-6" aria-labelledby="rsvp">
              <h2 id="rsvp" className="text-2xl [font-family:var(--inv-heading)]">
                {t.rsvpTitle}
              </h2>
              <p className="mt-2 text-sm opacity-75">{t.rsvpSoon}</p>
            </section>
          )}

          {c.sections.mabrouk && c.hostWhatsapp && (
            <MabroukBox
              hostPhone={c.hostWhatsapp}
              title={t.mabroukTitle}
              placeholder={t.mabroukPlaceholder}
              sendLabel={t.mabroukSend}
              nameLabel={t.rsvpName}
            />
          )}

          {invitation.plan !== "prestige" && (
            <footer className="mt-12 text-center text-xs opacity-60">
              <a href={`/${locale}`}>{t.madeWith}</a>
            </footer>
          )}
        </article>
      </OpeningGate>
    </div>
  );
}

function Names({ content, locale }: { content: InvitationContent; locale: Locale }) {
  if (content.eventType === "birthday") return <>{pickText(content.celebrant, locale)}</>;
  return (
    <>
      {pickText(content.partnerA, locale)}
      <span className="mx-3 inline-block opacity-60">{locale === "ar" ? "و" : "&"}</span>
      {pickText(content.partnerB, locale)}
    </>
  );
}

function CeremonyCard({
  ceremony: c,
  locale,
  t,
  title,
}: {
  ceremony: Ceremony;
  locale: Locale;
  t: Dictionary["invitation"];
  title: string;
}) {
  const start = new Date(c.startsAt);
  if (Number.isNaN(start.getTime())) return null;
  const date = formatDate(start, locale, {
    timeZone: c.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const time = formatDate(start, locale, {
    timeZone: c.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const where = c.lat !== undefined && c.lng !== undefined ? `${c.lat},${c.lng}` : `${c.venueName} ${c.address ?? ""}`;
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
  const waze =
    c.lat !== undefined && c.lng !== undefined ? `https://waze.com/ul?ll=${c.lat},${c.lng}&navigate=yes` : undefined;
  const end = c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 4 * 3600_000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${pickText(c.title, locale)} · ${title}`)}&dates=${fmt(start)}/${fmt(end)}&location=${encodeURIComponent(`${c.venueName}, ${c.address ?? ""}`)}`;

  return (
    <li className="rounded-3xl border border-[var(--inv-mid)]/40 bg-white/80 p-5">
      <h3 className="text-xl [font-family:var(--inv-heading)]" style={{ color: "var(--inv-deep)" }}>
        {pickText(c.title, locale)}
      </h3>
      <p className="mt-1 capitalize">
        {date} · <span dir="ltr">{time}</span>
      </p>
      <p className="mt-1 opacity-80">
        {c.venueName}
        {c.address ? `, ${c.address}` : ""}
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <a
          className="rounded-full px-3 py-1.5 text-white"
          style={{ background: "var(--inv-deep)" }}
          href={gmaps}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.directions}
        </a>
        {waze && (
          <a
            className="rounded-full border border-current/25 px-3 py-1.5"
            href={waze}
            target="_blank"
            rel="noopener noreferrer"
          >
            Waze
          </a>
        )}
        <a
          className="rounded-full border border-current/25 px-3 py-1.5"
          href={gcal}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.calendar}
        </a>
      </div>
    </li>
  );
}

function DraftWatermark({ label }: { label: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <span className="-rotate-12 text-7xl font-bold uppercase tracking-widest text-black/10">{label}</span>
    </div>
  );
}
