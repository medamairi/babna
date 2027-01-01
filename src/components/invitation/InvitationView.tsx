import type { CSSProperties } from "react";
import { fontVar } from "@/app/i/fonts";
import { invitationTitle, type Ceremony, type InvitationContent } from "@/lib/content/schemas";
import { dirFor, formatDate, formatNumber, pickText, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { PublishedInvitation } from "@/lib/invitations/demo";
import { mapsUrl, venuesOf } from "@/lib/invitations/venues";
import { entranceFor } from "@/lib/entrances";
import { has3D, monogramOf, resolveOpening, type OpeningKey } from "@/lib/openings";
import { paletteVars, sceneLayers, type SignatureStyle, type TemplateDefinition } from "@/lib/templates";
import { mabroukLink } from "@/lib/whatsapp";
import { Countdown } from "./Countdown";
import { MabroukBox } from "./MabroukBox";
import { OpeningGate } from "./OpeningGate";
import { RsvpForm } from "./RsvpForm";
import { SignatureView } from "./signature/SignatureView";
import { StoryMotion } from "./StoryMotion";
import { VersionWatcher } from "./VersionWatcher";
import { songFile } from "@/lib/songs";

interface Props {
  invitation: PublishedInvitation;
  template: TemplateDefinition;
  locale: Locale;
  t: Dictionary["invitation"];
  /** Editor preview: no opening gate, no version polling. */
  preview?: boolean;
  /** Editor full-screen preview: the opening fills the screen as on the real link, not the 700px phone frame. */
  fullScreen?: boolean;
  /** Editor preview of the opening: show the gate inside the phone frame. */
  showOpening?: boolean;
  /** Force an opening (demo links with ?opening=). */
  openingOverride?: OpeningKey;
  /** Signature templates: guest name from a personal link (?to=). */
  guestName?: string;
  /** Signature templates: force the cover style (demo links with ?gate=). */
  gateOverride?: NonNullable<SignatureStyle["gate"]>;
  /** Demo only (?real=1): preview the photographic realism layer on a drawn template. */
  realPreview?: boolean;
}

export function InvitationView({
  invitation,
  template,
  locale,
  t,
  preview = false,
  fullScreen = false,
  showOpening = false,
  openingOverride,
  guestName,
  gateOverride,
  realPreview,
}: Props) {
  if (template.layout === "signature" && template.signature) {
    return (
      <SignatureView
        invitation={invitation}
        template={{
          ...template,
          signature: {
            ...template.signature,
            ...(gateOverride && { gate: gateOverride }),
            ...(realPreview &&
              !template.signature.real && {
                real: { paper: "/signature/real/velours/paper.webp", photo: "/signature/real/print-rings.webp" },
              }),
          },
        }}
        guestName={guestName}
        locale={locale}
        t={t}
        preview={preview}
        fullScreen={fullScreen}
        showOpening={showOpening}
        draftLabel={invitation.status === "draft" ? <DraftWatermark label={t.draft} /> : undefined}
      />
    );
  }
  const palette = template.palettes[invitation.paletteIndex] ?? template.palettes[0];
  const c = invitation.content;
  const headingFont = locale === "ar" ? fontVar(template.fonts.arabic) : fontVar(template.fonts.latin);
  const style = {
    ...paletteVars(palette),
    "--inv-heading": headingFont,
    "--inv-body": locale === "ar" ? fontVar(template.fonts.arabic) : "var(--font-plex, system-ui)",
  } as CSSProperties;
  const other = c.languages.find((l) => l !== locale);
  const layers = sceneLayers(template, invitation.paletteIndex);
  const opening = openingOverride ?? resolveOpening(template, c.opening);
  const firstDate = firstCeremonyDate(c, locale);
  const entrance = entranceFor(template, invitation.paletteIndex, opening);
  const languages =
    c.languages.length > 1
      ? c.languages.map((l) => ({
          code: l,
          label: l === "ar" ? "العربية" : "Français",
          href: `?lang=${l}${openingOverride ? `&opening=${openingOverride}` : ""}`,
          current: l === locale,
        }))
      : undefined;

  const big = bigDay(c);
  const mainPlace = big ? cityOf(big) : undefined;
  const shortDate = big ? numericDate(big) : undefined;
  const title = invitationTitle(c, locale);
  const isConference = c.eventType === "conference";
  // Online RSVP (F-GST-01); WhatsApp to the host stays as a second way to answer.
  // Conferences without a registration link answer with the same form (visitor test, Dec 17).
  const rsvpOn = c.sections.rsvp && !(isConference && c.registrationUrl);
  const confirmHref = rsvpOn ? "#rsvp" : undefined;
  const whatsappHref =
    rsvpOn && c.hostWhatsapp ? mabroukLink(c.hostWhatsapp, t.confirmText.replace("{title}", title)) : undefined;
  const registerHref = isConference ? c.registrationUrl : undefined;
  const dressCodes = c.sections.dressCode
    ? c.ceremonies.map((cer) => pickText(cer.dressCode, locale)).filter(Boolean)
    : [];
  const ceremonies = [...c.ceremonies].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const venues = venuesOf(ceremonies.filter((cer) => !Number.isNaN(new Date(cer.startsAt).getTime())));
  const marquee = [title, shortDate, mainPlace].filter(Boolean) as string[];

  return (
    <div
      lang={locale}
      dir={dirFor(locale)}
      style={{ ...style, "--inv-screen": preview && !fullScreen ? "700px" : "100svh" } as CSSProperties}
      className="min-h-dvh bg-[var(--inv-light)] text-[var(--inv-ink)] [font-family:var(--inv-body)]"
    >
      <StoryMotion className="relative">
        {/* The template illustration stays on screen (sticky stage) and slowly zooms with the scroll. */}
        <div
          aria-hidden
          className="pointer-events-none sticky top-0 z-0 -mb-[var(--inv-screen)] h-[var(--inv-screen)] overflow-hidden"
        >
          <div data-stage className="absolute inset-0 origin-[50%_35%] will-change-transform">
            {"hq" in layers ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- HQ illustration, slow camera drift in CSS */}
                <img
                  src={layers.hq}
                  alt=""
                  fetchPriority="high"
                  className="inv-drift absolute inset-0 h-full w-full object-cover"
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- sparkles animated by CSS inside the SVG */}
                <img src={layers.fx} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- animated SVG scene: its CSS motion runs inside <img>, no JS
              <img src={layers.svg} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
            )}
          </div>
          <div data-veil className="absolute inset-0 bg-[var(--inv-light)] opacity-0" />
        </div>
        {!preview && <VersionWatcher slug={invitation.slug} version={invitation.version} label={t.updated} />}
        {invitation.status === "draft" && <DraftWatermark label={t.draft} />}
        <OpeningGate
          bypass={preview && !showOpening}
          contained={preview && !fullScreen}
          opening={opening}
          monogram={monogram(c, locale)}
          date={firstDate}
          labels={t.openingLabels}
          languages={preview ? undefined : languages}
          title={title}
          chip={
            ("families" in c && c.families && pickText(c.families, locale)) ||
            (isConference && c.organizer && pickText(c.organizer, locale)) ||
            undefined
          }
          openLabel={t.open}
          hint={t.openHint}
          skipLabel={t.skip}
          allow3D={has3D(opening) || !!entrance}
          entrance={entrance}
          particles={template.theme === "fetes" ? "confetti" : "dust"}
          songUrl={songFile(c.song).url}
          songStart={songFile(c.song).startAt}
        >
          <article className="relative z-10">
            {/* 1. Hero: names over the illustration */}
            <header data-rv className="inv-scene justify-end pb-24 text-center">
              <div
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-3/4"
                style={{
                  background:
                    // Ends at the scroll veil's strength (55%), so no hard edge shows where the next scene starts.
                    "linear-gradient(180deg, transparent, color-mix(in srgb, var(--inv-light) 62%, transparent) 55%, color-mix(in srgb, var(--inv-light) 55%, transparent))",
                }}
              />
              {other && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className="inv-pill absolute end-5 top-[max(1.25rem,env(safe-area-inset-top))] !px-4 !py-2 !tracking-normal normal-case"
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
              <div className="relative">
                {isConference && c.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- host logo (data URL or https)
                  <img src={c.logoUrl} alt="" className="mx-auto mb-6 h-16 w-auto max-w-48 object-contain" />
                )}
                <p className="inv-eyebrow">
                  {isConference && c.organizer && pickText(c.organizer, locale)
                    ? `${t.organizedBy} ${pickText(c.organizer, locale)}`
                    : "families" in c && c.families
                      ? pickText(c.families, locale)
                      : t.openingLabels.saveTheDate}
                </p>
                <h1
                  className={`mt-6 leading-[0.88] tracking-[-0.02em] [font-family:var(--inv-heading)] ${isConference ? "text-[clamp(2.75rem,12vw,4.5rem)]" : "text-[clamp(3.5rem,22vw,7.5rem)]"}`}
                >
                  <HeroNames content={c} locale={locale} />
                </h1>
                {shortDate && (
                  <p className="mt-7 text-sm tracking-[0.3em] uppercase">
                    <span dir="ltr">{shortDate}</span>
                    {mainPlace && <span className="opacity-70"> · {mainPlace}</span>}
                  </p>
                )}
              </div>
              {!preview && (
                <p className="inv-cue absolute inset-x-0 bottom-7 text-[0.65rem] tracking-[0.35em] uppercase opacity-60">
                  {t.scroll}
                </p>
              )}
            </header>

            {/* 2. Moving band */}
            {marquee.length > 1 && (
              <div
                aria-hidden
                className="inv-marquee overflow-hidden border-y py-4 whitespace-nowrap backdrop-blur-md"
                style={{
                  borderColor: "color-mix(in srgb, var(--inv-deep) 40%, transparent)",
                  background: "color-mix(in srgb, var(--inv-light) 55%, transparent)",
                }}
              >
                <div>
                  {[0, 1].map((k) => (
                    <span key={k} className="flex items-center text-3xl italic [font-family:var(--inv-heading)]">
                      {[...marquee, ...marquee].map((m, i) => (
                        <span key={i} className="flex items-center">
                          <span className="px-5">{m}</span>
                          <span className="text-lg not-italic" style={{ color: "var(--inv-deep)" }}>
                            ✦
                          </span>
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 3. The message, lit word by word */}
            {c.message && pickText(c.message, locale) && (
              <section className="inv-scene items-center text-center">
                <p
                  data-words
                  className="max-w-md text-[clamp(2rem,9vw,2.6rem)] leading-[1.15] [font-family:var(--inv-heading)]"
                >
                  <Words
                    text={[
                      "families" in c && c.families ? pickText(c.families, locale) : "",
                      c.eventType === "birthday" ? pickText(c.celebrant, locale) : "",
                      pickText(c.message, locale),
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  />
                </p>
              </section>
            )}

            {/* 4. The big day: calendar and countdown */}
            {big && !isConference && (
              <section className="inv-scene items-center text-center">
                <p data-rv className="inv-eyebrow">
                  {t.bigDay}
                </p>
                <MonthCalendar ceremony={big} locale={locale} />
                {c.sections.countdown && (
                  <Countdown target={big.startsAt} locale={locale} units={t.units} today={t.today} />
                )}
              </section>
            )}

            {/* 5. Programme: one full-screen chapter per moment */}
            {c.sections.programme &&
              ceremonies.map((cer, i) => (
                <Chapter key={cer.id} ceremony={cer} index={i} locale={locale} t={t} title={title} />
              ))}

            {/* 5b. Several places: one list with the directions to each; the floating button leads here */}
            {venues.length > 1 && (
              <section id="lieux" className="inv-scene" aria-labelledby="venues">
                <h2 id="venues" data-rv className="inv-h2">
                  {t.signature.venuesEyebrow}
                </h2>
                <ul className="mt-10 space-y-10">
                  {venues.map(({ place, ceremonies: held }) => (
                    <li key={held[0].id} data-rv>
                      <p className="opacity-70">
                        {[...new Set(held.map((cer) => pickText(cer.title, locale)))].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-1 text-2xl [font-family:var(--inv-heading)]">{place.venueName}</p>
                      {place.address && <p className="opacity-70">{place.address}</p>}
                      <a
                        className="inv-pill inv-pill-solid mt-4"
                        href={mapsUrl(place)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${t.directions} · ${place.venueName}`}
                      >
                        {t.directions}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {isConference && c.agenda.length > 0 && (
              <section className="inv-scene" aria-labelledby="agenda">
                <p data-rv className="inv-eyebrow">
                  {t.moments}
                </p>
                <h2 id="agenda" data-rv className="inv-h2 inv-d1 mt-4">
                  {t.agenda}
                </h2>
                <ol className="mt-10">
                  {[...c.agenda]
                    .sort((a, b) => a.time.localeCompare(b.time))
                    .map((a) => (
                      <li
                        key={a.id}
                        data-rv
                        className="flex items-baseline gap-5 border-b py-5"
                        style={{ borderColor: "color-mix(in srgb, var(--inv-deep) 30%, transparent)" }}
                      >
                        <span
                          dir="ltr"
                          className="w-20 shrink-0 text-3xl [font-family:var(--inv-heading)]"
                          style={{ color: "var(--inv-deep)" }}
                        >
                          {a.time}
                        </span>
                        <span className="text-lg">
                          {pickText(a.title, locale)}
                          {a.speaker && <span className="block text-sm opacity-70">{a.speaker}</span>}
                        </span>
                      </li>
                    ))}
                </ol>
              </section>
            )}

            {isConference && c.speakers.length > 0 && (
              <section className="inv-scene" aria-labelledby="speakers">
                <h2 id="speakers" data-rv className="inv-h2">
                  {t.speakers}
                </h2>
                <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10">
                  {c.speakers.map((sp, i) => (
                    <li key={sp.id} data-rv className={`inv-d${(i % 4) + 1}`}>
                      <span
                        aria-hidden
                        className="flex h-20 w-20 items-center justify-center rounded-full text-2xl text-[var(--inv-light)] [font-family:var(--inv-heading)]"
                        style={{ background: "var(--inv-deep)" }}
                      >
                        {initials(sp.name)}
                      </span>
                      <span className="mt-4 block text-xl [font-family:var(--inv-heading)]">{sp.name}</span>
                      {sp.role && <span className="text-sm opacity-70">{pickText(sp.role, locale)}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {dressCodes.length > 0 && (
              <section className="inv-scene" aria-labelledby="dresscode">
                <p data-rv className="inv-eyebrow">
                  {t.dressCode}
                </p>
                <h2 id="dresscode" data-rv className="inv-h2 inv-d1 mt-4">
                  {dressCodes[0]}
                </h2>
                {dressCodes.slice(1).map((d) => (
                  <p key={d} data-rv className="mt-3 text-xl">
                    {d}
                  </p>
                ))}
                <div data-rv className="inv-d2 mt-10 flex gap-3">
                  {[palette.light, palette.sky, palette.mid, palette.accent, palette.deep].map((col) => (
                    <i
                      key={col}
                      className="h-12 w-12 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
                      style={{ background: col }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* 6. Answer */}
            {registerHref ? (
              <section className="inv-scene items-center text-center" aria-labelledby="register">
                <h2 id="register" data-rv className="inv-h2">
                  {t.register}
                </h2>
                <a
                  data-rv
                  href={registerHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inv-d1 inv-pill inv-pill-solid mt-10 w-full max-w-xs !py-5 !text-sm"
                >
                  {t.register}
                </a>
                <p data-rv className="inv-d2 mt-4 text-sm opacity-70">
                  {t.registerHint}
                </p>
              </section>
            ) : (
              rsvpOn && (
                <RsvpForm
                  slug={invitation.slug}
                  locale={locale}
                  t={t}
                  preview={preview || invitation.status === "draft"}
                  whatsappHref={whatsappHref}
                  ceremonies={ceremonies.map((cer) => ({
                    id: cer.id,
                    label: `${pickText(cer.title, locale)} · ${formatDate(new Date(cer.startsAt), locale, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      timeZone: cer.timezone,
                    })}`,
                  }))}
                />
              )
            )}

            {c.sections.mabrouk && !isConference && c.hostWhatsapp && (
              <MabroukBox
                hostPhone={c.hostWhatsapp}
                eyebrow={t.mabroukEyebrow}
                title={t.mabroukTitle}
                placeholder={t.mabroukPlaceholder}
                sendLabel={t.mabroukSend}
                nameLabel={t.rsvpName}
              />
            )}

            {/* 7. Signature */}
            <footer className="flex min-h-[60svh] flex-col items-center justify-center pb-32 text-center">
              <p
                data-rv
                className="text-7xl italic [font-family:var(--inv-heading)]"
                style={{ color: "var(--inv-deep)" }}
              >
                {monogram(c, locale)}
              </p>
            </footer>

            {/* Floating actions */}
            {(confirmHref || registerHref || big) && (
              <nav
                data-dock
                className="inv-dock sticky bottom-[max(0.9rem,env(safe-area-inset-bottom))] z-20 mx-3.5 mt-[-4.5rem] mb-3.5 flex gap-2 rounded-full p-2 shadow-[0_10px_30px_rgb(0_0_0/0.12)] backdrop-blur-xl"
                style={{ background: "color-mix(in srgb, white 72%, transparent)" }}
              >
                {(confirmHref || registerHref) && (
                  <a
                    href={confirmHref ?? registerHref}
                    {...(confirmHref ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="flex-1 rounded-full py-3.5 text-center text-sm font-semibold text-[var(--inv-light)]"
                    style={{ background: "var(--inv-ink)" }}
                  >
                    {confirmHref ? t.confirm : t.register}
                  </a>
                )}
                {big && (
                  <a
                    href={venues.length > 1 ? "#lieux" : mapsUrl(venues[0]?.place ?? big)}
                    {...(venues.length > 1 ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="flex-1 rounded-full py-3.5 text-center text-sm font-semibold"
                  >
                    {t.directions}
                  </a>
                )}
              </nav>
            )}
          </article>
        </OpeningGate>
      </StoryMotion>
    </div>
  );
}

function monogram(c: InvitationContent, locale: Locale): string {
  if (c.eventType === "birthday") return monogramOf([pickText(c.celebrant, locale)]);
  if (c.eventType === "conference") {
    const words = pickText(c.eventName, locale)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !/^\d+$/.test(w));
    return monogramOf(words.slice(0, 2)).replace(" & ", "");
  }
  return monogramOf([pickText(c.partnerA, locale), pickText(c.partnerB, locale)]);
}

/** First ceremony's date in full ("samedi 10 juillet 2027"), Western digits. */
function firstCeremonyDate(c: InvitationContent, locale: Locale): string | undefined {
  const first = [...c.ceremonies].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  if (!first) return undefined;
  const d = new Date(first.startsAt);
  if (Number.isNaN(d.getTime())) return undefined;
  return formatDate(d, locale, {
    timeZone: first.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** The main day: the last moment of the programme (the wedding party closes the wedding week). */
function bigDay(c: InvitationContent): Ceremony | undefined {
  const valid = c.ceremonies.filter((cer) => !Number.isNaN(new Date(cer.startsAt).getTime()));
  return [...valid].sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0];
}

const cityOf = (cer: Ceremony) => (cer.address ? cer.address.split(",").pop()!.trim() : cer.venueName);

/** 10.07.2027, Western digits in every language (built from parts so Arabic bidi marks never reorder it). */
function numericDate(cer: Ceremony): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: cer.timezone, day: "2-digit", month: "2-digit", year: "numeric" })
      .formatToParts(new Date(cer.startsAt))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.day}.${parts.month}.${parts.year}`;
}

function Words({ text }: { text: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((w, i) => (
        <span key={i} data-w>
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

function HeroNames({ content, locale }: { content: InvitationContent; locale: Locale }) {
  if (content.eventType === "birthday")
    return (
      <span className="inv-mask">
        <span>{pickText(content.celebrant, locale)}</span>
      </span>
    );
  if (content.eventType === "conference")
    return (
      <span className="inv-mask">
        <span>{pickText(content.eventName, locale)}</span>
      </span>
    );
  return (
    <>
      <span className="inv-mask">
        <span>{pickText(content.partnerA, locale)}</span>
      </span>
      <span className="inv-mask">
        <span className="my-2 text-[0.45em] italic" style={{ color: "var(--inv-deep)" }}>
          {locale === "ar" ? "و" : "&"}
        </span>
      </span>
      <span className="inv-mask">
        <span>{pickText(content.partnerB, locale)}</span>
      </span>
    </>
  );
}

/** Month of the big day with the day circled (Monday first, Western digits). */
function MonthCalendar({ ceremony, locale }: { ceremony: Ceremony; locale: Locale }) {
  const date = new Date(ceremony.startsAt);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ceremony.timezone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // 1 Jan 2024 was a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    formatDate(new Date(Date.UTC(2024, 0, 1 + i)), locale, { weekday: "narrow", timeZone: "UTC" }),
  );
  const weekday = formatDate(date, locale, { timeZone: ceremony.timezone, weekday: "long" });
  const monthTitle = formatDate(date, locale, { timeZone: ceremony.timezone, month: "long", year: "numeric" });
  return (
    <div data-rv className="inv-d1 w-full max-w-xs">
      <p className="mt-3 text-xl capitalize">{weekday}</p>
      <p
        dir="ltr"
        className="inv-outline text-[clamp(8rem,44vw,12rem)] leading-[0.85] [font-family:var(--inv-heading)]"
      >
        {formatNumber(day, locale)}
      </p>
      <p className="text-3xl capitalize italic [font-family:var(--inv-heading)]">{monthTitle}</p>
      <div className="mt-8 grid grid-cols-7 gap-y-1 text-sm" aria-hidden>
        {weekdays.map((w, i) => (
          <b key={i} className="pb-2 text-[0.65rem] font-medium" style={{ color: "var(--inv-deep)" }}>
            {w}
          </b>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            className={`relative py-1.5 ${i + 1 === day ? "font-semibold" : "opacity-75"}`}
            style={i + 1 === day ? { color: "var(--inv-deep)" } : undefined}
          >
            {formatNumber(i + 1, locale)}
            {i + 1 === day && (
              <svg
                viewBox="0 0 40 40"
                className="inv-cal-ring absolute top-1/2 left-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 -rotate-[100deg] overflow-visible"
              >
                <circle cx="20" cy="20" r="19" fill="none" stroke="var(--inv-deep)" strokeWidth="1.2" />
              </svg>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function Chapter({
  ceremony: c,
  index,
  locale,
  t,
  title,
}: {
  ceremony: Ceremony;
  index: number;
  locale: Locale;
  t: Dictionary["invitation"];
  title: string;
}) {
  const start = new Date(c.startsAt);
  if (Number.isNaN(start.getTime())) return null;
  const date = formatDate(start, locale, { timeZone: c.timezone, weekday: "long", day: "numeric", month: "long" });
  const time = formatDate(start, locale, { timeZone: c.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const end = c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 4 * 3600_000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${pickText(c.title, locale)} · ${title}`)}&dates=${fmt(start)}/${fmt(end)}&location=${encodeURIComponent(`${c.venueName}, ${c.address ?? ""}`)}`;

  return (
    <section className="inv-scene" aria-label={pickText(c.title, locale)}>
      <p
        data-rv
        dir="ltr"
        className="inv-outline mb-4 text-[10rem] leading-[0.75] [font-family:var(--inv-heading)] rtl:text-end"
      >
        {formatNumber(index + 1, locale, { minimumIntegerDigits: 2 })}
      </p>
      <p data-rv className="inv-eyebrow inv-d1">
        {date}
      </p>
      <h3 data-rv className="inv-d1 mt-3 text-[clamp(2.6rem,13vw,3.6rem)] leading-none [font-family:var(--inv-heading)]">
        {pickText(c.title, locale)}
      </h3>
      <p data-rv dir="ltr" className="inv-d2 mt-7 text-7xl leading-none [font-family:var(--inv-heading)] rtl:text-end">
        {time}
      </p>
      <p data-rv className="inv-d2 mt-3 text-xl">
        {c.venueName}
      </p>
      {c.address && (
        <p data-rv className="inv-d2 opacity-70">
          {c.address}
        </p>
      )}
      {c.note && pickText(c.note, locale) && (
        <p data-rv className="inv-d2 mt-3 max-w-sm opacity-80">
          {pickText(c.note, locale)}
        </p>
      )}
      <div data-rv className="inv-d3 mt-8 flex flex-wrap gap-2.5">
        <a className="inv-pill inv-pill-solid" href={mapsUrl(c)} target="_blank" rel="noopener noreferrer">
          {t.directions}
        </a>
        <a className="inv-pill" href={gcal} target="_blank" rel="noopener noreferrer">
          {t.calendar}
        </a>
      </div>
    </section>
  );
}

function DraftWatermark({ label }: { label: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <span className="-rotate-12 text-7xl font-bold uppercase tracking-widest text-black/10">{label}</span>
    </div>
  );
}
