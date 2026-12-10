import type { CSSProperties, ReactNode } from "react";
import { fontVar } from "@/app/i/fonts";
import { invitationTitle, type Ceremony, type VerseChoice } from "@/lib/content/schemas";
import { dirFor, formatDate, formatNumber, pickText, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { PublishedInvitation } from "@/lib/invitations/demo";
import { monogramOf } from "@/lib/openings";
import { paletteVars, type FloraPiece, type SignatureStyle, type TemplateDefinition } from "@/lib/templates";
import { BISMILLAH, VERSES, verseReference } from "@/lib/verses";
import { mabroukLink } from "@/lib/whatsapp";
import { MabroukBox } from "../MabroukBox";
import { RsvpForm } from "../RsvpForm";
import { StoryMotion } from "../StoryMotion";
import { VersionWatcher } from "../VersionWatcher";
import { SignatureCountdown } from "./SignatureCountdown";
import { SignatureGate } from "./SignatureGate";
import s from "./signature.module.css";

interface Props {
  invitation: PublishedInvitation;
  template: TemplateDefinition & { signature: SignatureStyle };
  locale: Locale;
  t: Dictionary["invitation"];
  preview?: boolean;
  showOpening?: boolean;
  draftLabel?: ReactNode;
  guestName?: string;
}

/**
 * Signature layout (Dec 2026): a stationery invitation on ivory cotton paper. Gatefold card with ribbon and
 * wax seal, Quran verse, both families, names in gold calligraphy, calendar with a drawn heart, programme
 * timeline, venue, dress-code colours, RSVP and a closing line, framed by botanical watercolours.
 */
export function SignatureView({
  invitation,
  template,
  locale,
  t,
  preview = false,
  showOpening = false,
  draftLabel,
  guestName,
}: Props) {
  // Palette 2, 3... swap in the style's colour variant (paper, ink, gilding, ribbon, seal).
  const variant = template.signature.variants?.[invitation.paletteIndex - 1]?.colours;
  const sg = variant ? { ...template.signature, ...variant } : template.signature;
  const c = invitation.content;
  const L = t.signature;
  const palette = template.palettes[invitation.paletteIndex] ?? template.palettes[0];
  const style = {
    ...paletteVars(palette),
    "--sg-paper": sg.paper,
    "--sg-ink": sg.ink,
    "--sg-ink-soft": sg.inkSoft,
    "--sg-gold-1": sg.gold[0],
    "--sg-gold-2": sg.gold[1],
    "--sg-gold-3": sg.gold[2],
    "--sg-ribbon": sg.ribbon,
    "--sg-ribbon-edge": sg.ribbonEdge,
    "--sg-seal-ink": sg.sealInk,
    "--sg-heart": sg.heart ?? "#C79A9A",
    "--sg-ar-display": `${fontVar(sg.fonts.arDisplay)}, serif`,
    "--sg-fr-display": `${fontVar(sg.fonts.frDisplay)}, cursive`,
    ...(sg.fonts.arText ? { "--sg-ar-text": `${fontVar(sg.fonts.arText)}, sans-serif` } : {}),
    ...(sg.fonts.frText ? { "--sg-fr-text": `${fontVar(sg.fonts.frText)}, sans-serif` } : {}),
    "--sg-ar-weight": sg.fonts.arWeight ?? 700,
    "--sg-scale-ar": sg.fonts.scaleAr ?? 1,
    "--sg-scale-fr": sg.fonts.scaleFr ?? 1,
    ...(sg.fonts.tallAr && locale === "ar" ? { "--sg-title-lh": 1.9, "--sg-eyebrow-gap": "14px" } : {}),
    "--inv-heading": locale === "ar" ? "var(--tf-ruqaa)" : "var(--tf-pinyon)",
    "--inv-body": locale === "ar" ? "var(--tf-amiri)" : "var(--tf-cormorant)",
  } as CSSProperties;

  const couple = c.eventType === "wedding" || c.eventType === "engagement" ? c : undefined;
  const nameA = couple ? pickText(couple.partnerA, locale) : invitationTitle(c, locale);
  const nameB = couple ? pickText(couple.partnerB, locale) : "";
  const title = invitationTitle(c, locale);
  const conf = c.eventType === "conference" ? c : undefined;
  // Personal per-guest links are a Prestige extra (business study v3).
  const guest = invitation.plan === "prestige" ? guestName : undefined;
  const age = c.eventType === "birthday" ? c.age : undefined;
  const kicker =
    c.eventType === "engagement"
      ? L.kickerEngagement
      : c.eventType === "birthday"
        ? L.kickerBirthday
        : c.eventType === "conference"
          ? L.kickerConference
          : L.kicker;
  const ceremonies = [...c.ceremonies]
    .filter((cer) => !Number.isNaN(new Date(cer.startsAt).getTime()))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const big = ceremonies[ceremonies.length - 1];
  const verse: VerseChoice = (couple?.verse as VerseChoice | undefined) ?? sg.verse;
  const famA = couple?.familyA && pickText(couple.familyA, locale);
  const famB = couple?.familyB && pickText(couple.familyB, locale);
  const famLine = couple?.families && pickText(couple.families, locale);
  const message = c.message && pickText(c.message, locale);
  const dressCodes = c.sections.dressCode
    ? ceremonies.map((cer) => pickText(cer.dressCode, locale)).filter(Boolean)
    : [];
  const rsvpOn = c.eventType !== "conference" && c.sections.rsvp;
  const whatsappHref =
    rsvpOn && c.hostWhatsapp ? mabroukLink(c.hostWhatsapp, t.confirmText.replace("{title}", title)) : undefined;
  const mono = monogramOf([nameA, nameB].filter(Boolean)).replace(" & ", locale === "ar" ? " " : "&");
  const other = c.languages.find((l) => l !== locale);
  const languages =
    !preview && c.languages.length > 1
      ? c.languages.map((l) => ({
          code: l,
          label: l === "ar" ? "العربية" : "Français",
          href: `?lang=${l}${guest ? `&to=${encodeURIComponent(guest)}` : ""}`,
          current: l === locale,
        }))
      : undefined;
  const dp = big ? dateParts(big, locale) : undefined;

  return (
    <div
      lang={locale}
      dir={dirFor(locale)}
      data-lang={locale}
      data-event={c.eventType}
      data-tone={sg.tone ?? "light"}
      data-upper={sg.fonts.upper ? "" : undefined}
      data-arch={sg.arch ? "" : undefined}
      className={s.root}
      style={style}
    >
      {!preview && <VersionWatcher slug={invitation.slug} version={invitation.version} label={t.updated} />}
      {draftLabel}
      <SignatureGate
        kind={sg.gate ?? "gatefold"}
        petals={sg.petals}
        bypass={(preview && !showOpening) || sg.gate === "none"}
        contained={preview}
        left={
          <>
            {sg.deco && sg.gate !== "slide" && <Deco side="start" />}
            <Flora pieces={sg.flora.coverLeft} eager still />
          </>
        }
        right={
          <>
            {sg.deco && sg.gate !== "slide" && <Deco side="end" />}
            {sg.confetti && <Confetti seed={3} />}
            <Flora pieces={sg.flora.coverRight} eager still />
          </>
        }
        top={
          <>
            {/* Mohamed (Dec 7): no names, family or date on the cover; they are revealed after the opening. */}
            <p className={s.kicker}>{kicker}</p>
            {guest ? (
              <>
                <p className={s.gateTo}>{L.to}</p>
                <p className={s.gateNames}>{guest}</p>
              </>
            ) : (
              <p className={s.gateNames}>{L.invited}</p>
            )}
          </>
        }
        monogram={mono}
        palace={sg.palace}
        bareDoor={sg.bareDoor}
        portal={sg.portal}
        sealSrc={`/signature/seal-${sg.seal}.webp`}
        sealLabel={t.openingLabels.seal}
        hint={
          sg.gate === "badge"
            ? L.touchBadge
            : sg.gate === "portal" || (sg.gate === "palace" && sg.bareDoor)
              ? L.touchDoor
              : sg.gate === "door" || sg.gate === "palace"
                ? L.touchBow
                : L.touchSeal
        }
        skipLabel={t.skip}
        languages={languages}
        languageLabel={t.openingLabels.language}
        songUrl={c.song?.kind === "upload" ? c.song.url : undefined}
        songStart={c.song?.startAt ?? 0}
      >
        <StoryMotion className={s.page}>
          {/* 1. Verse, families, names, date */}
          <header className={`${s.section} ${s.hero}`}>
            {sg.palace && !sg.noHallHero && (
              <div className={s.heroHall} style={{ backgroundImage: `url(${sg.palace}/hall.webp)` }} aria-hidden />
            )}
            {sg.portal && (
              <div
                className={`${s.heroHall} ${s.heroPortal}`}
                style={{ backgroundImage: `url(${sg.portal}/view.webp)` }}
                aria-hidden
              />
            )}
            {sg.scene && (
              <div
                className={s.heroScene}
                style={{ backgroundImage: `url(/signature/flora/${sg.scene}.webp)` }}
                aria-hidden
              />
            )}
            <Flora pieces={sg.flora.heroTop} eager />
            {sg.deco && <Deco side="both" />}
            {sg.confetti && <Confetti seed={7} />}
            {other && !preview && (
              <a
                href={`?lang=${other}`}
                hrefLang={other}
                className={`${s.btn} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
              >
                {other === "ar" ? "العربية" : "Français"}
              </a>
            )}
            {sg.couple && (
              // eslint-disable-next-line @next/next/no-img-element -- a painted cut-out, first thing after the opening
              <img className={s.heroCouple} src={`/signature/flora/${sg.couple}.webp`} alt="" width={682} height={760} />
            )}
            {verse !== "none" && (
              <div data-rv>
                <p className={`${s.bism} ${s.foil}`} lang="ar" dir="rtl">
                  {BISMILLAH}
                </p>
                {verse !== "bismillah" && (
                  <>
                    <p className={s.verse} lang="ar" dir="rtl">
                      {VERSES[verse].text}
                    </p>
                    <p className={s.verseRef}>{verseReference(verse, locale)}</p>
                  </>
                )}
              </div>
            )}
            {!sg.deco && <Ornament />}
            {famA && famB ? (
              <div data-rv className={s.families}>
                <p>
                  <small>{L.family}</small>
                  {stripFamily(famA)}
                </p>
                <span className={s.diamond} />
                <p>
                  <small>{L.family}</small>
                  {stripFamily(famB)}
                </p>
              </div>
            ) : (
              (famA || famB || famLine) && (
                <p data-rv className={s.familiesLine}>
                  {famA || famB || famLine}
                </p>
              )
            )}
            {sg.deco && <Crest />}
            {conf && (conf.logoUrl || conf.organizer) && (
              <div data-rv className={s.organizer}>
                {conf.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- host logo, small data URL or https
                  <img src={conf.logoUrl} alt="" />
                )}
                {conf.organizer && (
                  <p>
                    <small>{L.organizedBy}</small>
                    {pickText(conf.organizer, locale)}
                  </p>
                )}
              </div>
            )}
            {message && (
              <p data-rv className={s.inviteLine}>
                {message}
              </p>
            )}
            <h1 data-rv className={s.names}>
              <span className={`${s.n} ${s.foil}`}>{nameA}</span>
              {nameB && (
                <>
                  <span className={s.amp}>{locale === "ar" ? "و" : "&"}</span>
                  <span className={`${s.n} ${s.foil}`}>{nameB}</span>
                </>
              )}
            </h1>
            {age !== undefined && (
              <p data-rv className={s.age}>
                <span className={s.foil}>{formatNumber(age, locale)}</span>
                <small>{locale === "ar" && age >= 3 && age <= 10 ? L.yearsFew : L.years}</small>
              </p>
            )}
            {dp && (
              <>
                <div data-rv className={s.dateline}>
                  <span className={s.side}>{dp.weekday}</span>
                  <span className={s.day}>{dp.day}</span>
                  <span className={s.side}>{dp.month}</span>
                </div>
                <p data-rv className={s.year}>
                  {dp.year}
                </p>
                <p data-rv className={s.place}>
                  {[big!.venueName, big!.address].filter(Boolean).join(locale === "ar" ? "، " : ", ")}
                </p>
              </>
            )}
            <Flora pieces={sg.flora.heroBottom} eager />
          </header>
          {sg.strip && <Strip name={sg.strip} soft={sg.stripSoft} />}

          {/* 2. Calendar with the day in a heart, countdown */}
          {big && dp && (
            <section data-rv className={`${s.section} ${s.calendar}`}>
              <Flora pieces={sg.calFrame?.flora ? [] : sg.flora.calendar} />
              <p className={s.eyebrow}>{L.saveDate}</p>
              <h2 className={s.title}>{L.weMeet}</h2>
              {sg.calFrame ? (
                <div className={s.calFrame} data-kind={sg.calFrame.kind}>
                  <CalendarFrameArt kind={sg.calFrame.kind} />
                  {sg.calFrame.flora && <Flora pieces={sg.calFrame.flora} />}
                  <div className={s.calInner}>
                    <p className={s.month}>{dp.monthYear}</p>
                    <MonthGrid ceremony={big} locale={locale} ring={!!conf} />
                  </div>
                </div>
              ) : (
                <>
                  <p className={s.month}>{dp.monthYear}</p>
                  <MonthGrid ceremony={big} locale={locale} ring={!!conf} />
                </>
              )}
              {c.sections.countdown && (
                <SignatureCountdown target={big.startsAt} locale={locale} units={t.units} today={t.today} />
              )}
            </section>
          )}

          {/* 3. Programme */}
          {c.sections.programme && ceremonies.length > (conf?.agenda.length ? 1 : 0) && (
            <section data-rv className={`${s.section} ${s.programme}`}>
              <Flora pieces={sg.flora.programme} />
              <p className={s.eyebrow}>{L.programmeEyebrow}</p>
              <h2 className={s.title}>{L.programme}</h2>
              <ol className={s.timeline}>
                {ceremonies.map((cer, i) => (
                  <ProgrammeItem
                    key={cer.id}
                    ceremony={cer}
                    locale={locale}
                    showDay={new Set(ceremonies.map((x) => x.startsAt.slice(0, 10))).size > 1}
                    icon={ICONS[iconFor(cer, i)]}
                  />
                ))}
              </ol>
            </section>
          )}

          {/* 4. Venue of the big day */}
          {big && c.sections.map && (
            <section data-rv className={`${s.section} ${s.venue}`}>
              <Ornament diamond />
              <p className={s.eyebrow}>{L.venueEyebrow}</p>
              <h2 className={s.title}>{L.venue}</h2>
              <p className={s.venueName}>{big.venueName}</p>
              {big.address && <p className={s.venueAddress}>{big.address}</p>}
              <div className={s.buttons}>
                <a className={`${s.btn} ${s.btnSolid}`} href={mapsUrl(big)} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  {t.directions}
                </a>
                {big.lat !== undefined && big.lng !== undefined && (
                  <a
                    className={s.btn}
                    href={`https://waze.com/ul?ll=${big.lat},${big.lng}&navigate=yes`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Waze
                  </a>
                )}
                <a className={s.btn} href={calendarUrl(big, locale, title)} target="_blank" rel="noopener noreferrer">
                  {t.calendar}
                </a>
              </div>
            </section>
          )}

          {/* 4b. Conference: agenda, speakers, registration */}
          {conf && conf.agenda.length > 0 && (
            <section data-rv className={`${s.section} ${s.programme}`}>
              <Flora pieces={sg.flora.programme} />
              <p className={s.eyebrow}>{L.agendaEyebrow}</p>
              <h2 className={s.title}>{L.agenda}</h2>
              <ol className={s.agendaList}>
                {conf.agenda.map((a) => (
                  <li key={a.id}>
                    <time dir="ltr">{a.time}</time>
                    <p>
                      {pickText(a.title, locale)}
                      {a.speaker && <small>{a.speaker}</small>}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {conf && conf.speakers.length > 0 && (
            <section data-rv className={`${s.section} ${s.speakers}`}>
              <Ornament diamond />
              <p className={s.eyebrow}>{L.speakersEyebrow}</p>
              <h2 className={s.title}>{L.speakers}</h2>
              <ul>
                {conf.speakers.map((sp) => (
                  <li key={sp.id}>
                    <span className={s.monoRing} aria-hidden>
                      {monogramOf([sp.name]).slice(0, 2)}
                    </span>
                    <strong>{sp.name}</strong>
                    {sp.role && <small>{pickText(sp.role, locale)}</small>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {conf?.registrationUrl && (
            <section data-rv className={`${s.section} ${s.register}`}>
              <p className={s.eyebrow}>{L.registerEyebrow}</p>
              <h2 className={s.title}>{L.registerTitle}</h2>
              <div className={s.buttons}>
                <a
                  className={`${s.btn} ${s.btnSolid}`}
                  href={conf.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {L.register}
                </a>
              </div>
            </section>
          )}

          {/* 5. Dress code */}
          {dressCodes.length > 0 && (
            <section data-rv className={`${s.section} ${s.dress}`}>
              <Flora pieces={sg.flora.dress} />
              <p className={s.eyebrow}>{L.dressEyebrow}</p>
              <h2 className={s.title}>{L.dress}</h2>
              {dressCodes.map((d) => (
                <p key={d}>{d}</p>
              ))}
            </section>
          )}

          {/* 6. Answer */}
          {rsvpOn && (
            <div className={s.answer}>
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
            </div>
          )}
          {c.sections.mabrouk && c.hostWhatsapp && (
            <MabroukBox
              hostPhone={c.hostWhatsapp}
              eyebrow={t.mabroukEyebrow}
              title={t.mabroukTitle}
              placeholder={t.mabroukPlaceholder}
              sendLabel={t.mabroukSend}
              nameLabel={t.rsvpName}
            />
          )}

          {/* 7. Closing */}
          {sg.strip && <Strip name={sg.strip} flip soft={sg.stripSoft} />}
          <footer className={`${s.section} ${s.closing}`}>
            <Ornament />
            <p data-rv className={`${s.bye} ${s.foil}`}>
              {conf ? L.closingConference : L.closing}
            </p>
            <p data-rv className={s.sig}>
              {nameA}
              {nameB && ` ${locale === "ar" ? "و" : "&"} ${nameB}`}
              {dp && (
                <>
                  {" · "}
                  <span dir="ltr">{dp.numeric}</span>
                </>
              )}
            </p>
            {invitation.plan !== "prestige" && (
              <a href={`/${locale}`} className={s.made}>
                {t.madeWith}
              </a>
            )}
            <Flora pieces={sg.flora.closing} />
          </footer>
        </StoryMotion>
      </SignatureGate>
    </div>
  );
}

function Flora({ pieces, eager = false, still = false }: { pieces: FloraPiece[]; eager?: boolean; still?: boolean }) {
  return (
    <div className={s.flora} aria-hidden>
      {pieces.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- transparent botanical cut-outs, sized by hand
        <img
          key={i}
          src={`/signature/flora/${p.src}.webp`}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          data-sway={!still && p.sway ? "" : undefined}
          style={
            {
              width: p.w,
              top: p.top,
              bottom: p.bottom,
              left: p.left,
              right: p.right,
              filter: p.filter,
              "--r": `${p.rot}deg`,
              "--d": `${p.sway ?? 10}s`,
              scale: p.flip ? "-1 1" : undefined,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Frame drawn around the calendar, in the template's gold: a scalloped cartouche (floral templates, as ChungDoi's
 * Qasr), a pointed Moorish arch (Dar, Sidi Bou, Djerba, Sahara), a round arch (Palais, between its columns) or
 * stepped art-deco corners (pro templates). Two hairlines, a soft paper fill and a small crest top and bottom.
 */
function CalendarFrameArt({ kind }: { kind: NonNullable<SignatureStyle["calFrame"]>["kind"] }) {
  const shape = (i: number) => {
    // i = inset of the line from the outer edge (0 outer, 7 inner)
    const x0 = 10 + i;
    const x1 = 350 - i;
    const y1 = 410 - i;
    const P = (...n: number[]) => n.map((v) => Math.round(v * 10) / 10).join(" ");
    if (kind === "arch")
      return `M${P(x0, y1)}V${P(172 + i * 0.4)}C${P(x0, 98 + i, 108 + i * 0.6, 44 + i, 180, 14 + i * 1.3)}C${P(252 - i * 0.6, 44 + i, x1, 98 + i, x1, 172 + i * 0.4)}V${P(y1)}Z`;
    if (kind === "round") return `M${P(x0, y1)}V180A${P(170 - i, 166 - i)} 0 0 1 ${P(x1, 180)}V${P(y1)}Z`;
    const y0 = 22 + i;
    const c = 24 - i * 0.5;
    if (kind === "deco")
      return `M${P(x0 + c, y0)}H${P(x1 - c)}V${P(y0 + c * 0.5)}H${P(x1 - c * 0.5)}V${P(y0 + c)}H${P(x1)}V${P(y1 - c)}H${P(x1 - c * 0.5)}V${P(y1 - c * 0.5)}H${P(x1 - c)}V${P(y1)}H${P(x0 + c)}V${P(y1 - c * 0.5)}H${P(x0 + c * 0.5)}V${P(y1 - c)}H${P(x0)}V${P(y0 + c)}H${P(x0 + c * 0.5)}V${P(y0 + c * 0.5)}H${P(x0 + c)}Z`;
    // cartouche: concave corners and a raised scallop in the middle of the top and bottom edges
    const k = i * 0.4;
    return [
      `M${P(x0 + c, y0)}H${P(150 + i * 0.3)}`,
      `C${P(160, y0, 166, y0 - 10 + k, 180, y0 - 12 + k)}C${P(194, y0 - 10 + k, 200, y0, 210 - i * 0.3, y0)}`,
      `H${P(x1 - c)}A${P(c, c)} 0 0 0 ${P(x1, y0 + c)}V${P(y1 - c)}A${P(c, c)} 0 0 0 ${P(x1 - c, y1)}H${P(210 - i * 0.3)}`,
      `C${P(200, y1, 194, y1 + 10 - k, 180, y1 + 12 - k)}C${P(166, y1 + 10 - k, 160, y1, 150 + i * 0.3, y1)}`,
      `H${P(x0 + c)}A${P(c, c)} 0 0 0 ${P(x0, y1 - c)}V${P(y0 + c)}A${P(c, c)} 0 0 0 ${P(x0 + c, y0)}Z`,
    ].join("");
  };
  const crest = (y: number, up: boolean) => (
    <g className={s.calCrest} transform={`translate(180 ${y}) scale(1 ${up ? 1 : -1})`}>
      <path d="M0 -9L6 0 0 9-6 0Z" />
      <path d="M-8 0C-16 -8-28 -8-34 -2M8 0C16 -8 28 -8 34 -2M-8 2C-18 8-30 6-38 0M8 2C18 8 30 6 38 0" fill="none" />
    </g>
  );
  return (
    <svg className={s.calArt} viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <path className={s.calFill} d={shape(0)} />
      <path className={s.calLine} d={shape(0)} />
      <path className={s.calLine2} d={shape(7)} />
      {kind === "cartouche" && (
        <>
          {crest(12, true)}
          {crest(418, false)}
        </>
      )}
      {(kind === "arch" || kind === "round") && (
        <>
          <circle className={s.calDot} cx="180" cy={kind === "arch" ? 6 : 8} r="3.2" />
          {crest(418, false)}
        </>
      )}
      {kind === "deco" && (
        <g className={s.calCrest}>
          <path d="M162 22L180 8 198 22M168 22L180 13 192 22" fill="none" />
          <path d="M162 410L180 424 198 410M168 410L180 419 192 410" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** Wide watercolour panorama between sections (themed templates). */
function Strip({ name, flip = false, soft = false }: { name: string; flip?: boolean; soft?: boolean }) {
  return (
    <div className={s.strip} data-flip={flip ? "" : undefined} data-soft={soft ? "" : undefined} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- transparent watercolour, sized in CSS */}
      <img src={`/signature/flora/${name}.webp`} alt="" loading="lazy" decoding="async" />
    </div>
  );
}

/** Art-deco corners in gold hairline (pro templates). */
function Deco({ side }: { side: "start" | "end" | "both" }) {
  const corner = (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth=".8">
      <path d="M6 114V6h108" />
      <path d="M14 114V14h100" opacity=".6" />
      <path d="M14 58A44 44 0 0 1 58 14" />
      <path d="M14 44A30 30 0 0 1 44 14" />
      <path d="M14 30A16 16 0 0 1 30 14" />
      <path d="M14 14l30 30M14 30l18 18M30 14l18 18" opacity=".55" />
      <circle cx="52" cy="52" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
  return (
    <div className={s.deco} data-side={side} aria-hidden>
      {side !== "end" && <span data-c="ts">{corner}</span>}
      {side !== "start" && <span data-c="te">{corner}</span>}
      {side === "both" && (
        <>
          <span data-c="bs">{corner}</span>
          <span data-c="be">{corner}</span>
        </>
      )}
    </div>
  );
}

/** Art-deco sunburst crest above the title (pro templates). */
function Crest() {
  const rays = Array.from({ length: 13 }, (_, i) => -90 + (i * 180) / 12);
  return (
    <svg data-rv className={s.crest} viewBox="0 0 160 84" fill="none" stroke="currentColor" aria-hidden>
      <path d="M8 80h144" strokeWidth=".8" />
      <path d="M30 80a50 50 0 0 1 100 0" strokeWidth=".8" />
      <path d="M44 80a36 36 0 0 1 72 0" strokeWidth=".6" opacity=".7" />
      {rays.map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <path
            key={a}
            d={`M${80 + Math.sin(r) * 14} ${80 - Math.cos(r) * 14}L${80 + Math.sin(r) * 34} ${80 - Math.cos(r) * 34}`}
            strokeWidth=".7"
          />
        );
      })}
      <circle cx="80" cy="80" r="9" strokeWidth=".8" />
      <path d="M80 4l4 6-4 6-4-6z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Gold foil confetti scattered by a fixed seed (same on server and client). */
function Confetti({ seed }: { seed: number }) {
  // Deterministic pseudo-random sequence (same on server and client).
  const seq = Array.from({ length: 34 * 6 }).reduce<number[]>((acc) => {
    const prev = acc.length ? acc[acc.length - 1] : seed * 9301 + 49297;
    return [...acc, (prev * 9301 + 49297) % 233280];
  }, []);
  const at = (k: number) => seq[k] / 233280;
  const bits = Array.from({ length: 34 }, (_, i) => {
    const r = (j: number) => at(i * 6 + j);
    return {
      i,
      left: r(0) * 100,
      top: r(1) * 60,
      size: 3 + r(2) * 6,
      shape: r(3) > 0.6 ? "d" : r(4) > 0.5 ? "r" : "c",
      rot: r(5) * 180,
      delay: r(4) * 4,
    };
  });
  return (
    <div className={s.confetti} aria-hidden>
      {bits.map((b) => (
        <i
          key={b.i}
          data-shape={b.shape}
          style={
            {
              left: `${b.left}%`,
              top: `${b.top}%`,
              width: b.size,
              height: b.shape === "r" ? b.size * 2.2 : b.size,
              "--r": `${b.rot}deg`,
              animationDelay: `${b.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Ornament({ diamond = false }: { diamond?: boolean }) {
  return (
    <svg className={s.orn} viewBox="0 0 180 18" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden>
      {diamond ? (
        <>
          <path d="M2 9h70M108 9h70" />
          <path d="M90 2l7 7-7 7-7-7z" />
        </>
      ) : (
        <>
          <path d="M2 9h62M116 9h62" />
          <path d="M70 9c6-7 14-7 20 0 6 7 14 7 20 0-6-7-14-7-20 0-6 7-14 7-20 0z" />
          <circle cx="90" cy="9" r="2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/** "Famille Ben Salah" or "عائلة بن صالح" typed by the host: the label is already printed above. */
function stripFamily(name: string): string {
  return name.replace(/^\s*(famille|family|عائلة|عايلة)\s+/i, "");
}

function dateParts(cer: Ceremony, locale: Locale) {
  const d = new Date(cer.startsAt);
  const tz = cer.timezone;
  const num = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    weekday: formatDate(d, locale, { timeZone: tz, weekday: "long" }),
    day: formatDate(d, locale, { timeZone: tz, day: "numeric" }),
    month: formatDate(d, locale, { timeZone: tz, month: "long" }),
    year: num.year,
    monthYear: formatDate(d, locale, { timeZone: tz, month: "long", year: "numeric" }),
    numeric: `${num.day}.${num.month}.${num.year}`,
  };
}

/** Month of the big day, Monday first, the day inside a hand-drawn heart. */
function MonthGrid({ ceremony, locale, ring = false }: { ceremony: Ceremony; locale: Locale; ring?: boolean }) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ceremony.timezone, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(new Date(ceremony.startsAt))
      .map((p) => [p.type, p.value]),
  );
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    formatDate(new Date(Date.UTC(2024, 0, 1 + i)), locale, {
      weekday: locale === "ar" ? "short" : "narrow",
      timeZone: "UTC",
    })
      .replace(/^ال/, "")
      .slice(0, locale === "ar" ? 3 : 2),
  );
  return (
    <div className={s.cal} aria-hidden>
      {weekdays.map((w, i) => (
        <b key={i}>{w}</b>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <span key={`e${i}`} />
      ))}
      {Array.from({ length: days }, (_, i) =>
        i + 1 === day ? (
          <span key={i} className={s.on}>
            <svg viewBox="0 0 44 42">
              {ring ? (
                <>
                  <circle className={s.heartFill} cx="22" cy="21" r="17" />
                  <circle className={s.heartLine} cx="22" cy="21" r="20" />
                </>
              ) : (
                <>
                  <path
                    className={s.heartFill}
                    d="M22 38C10 29 3 22 3 13.5 3 7.7 7.6 3.5 13 3.5c4 0 7 2.2 9 5.5 2-3.3 5-5.5 9-5.5 5.4 0 10 4.2 10 10C41 22 34 29 22 38z"
                  />
                  <path
                    className={s.heartLine}
                    d="M22 40C9 30.5 1 23 1 13.5 1 6.6 6.4 1.5 13 1.5c4.2 0 7.3 2 9 4.8 1.7-2.8 4.8-4.8 9-4.8 6.6 0 12 5.1 12 12 0 9.5-8 17-21 26.5z"
                  />
                </>
              )}
            </svg>
            <em>{formatNumber(i + 1, locale)}</em>
          </span>
        ) : (
          <span key={i}>{formatNumber(i + 1, locale)}</span>
        ),
      )}
    </div>
  );
}

function ProgrammeItem({
  ceremony: c,
  locale,
  showDay,
  icon,
}: {
  ceremony: Ceremony;
  locale: Locale;
  showDay: boolean;
  icon: ReactNode;
}) {
  const start = new Date(c.startsAt);
  const time = formatDate(start, locale, {
    timeZone: c.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (
    <li className={s.event}>
      <span className={s.icon} aria-hidden>
        {icon}
      </span>
      <div className={s.eventText}>
        <p className={s.time} dir="ltr">
          {time}
        </p>
        {showDay && (
          <p className={s.eventDay}>
            {formatDate(start, locale, { timeZone: c.timezone, weekday: "long", day: "numeric", month: "long" })}
          </p>
        )}
        <p className={s.eventName}>{pickText(c.title, locale)}</p>
        <p className={s.eventPlace}>
          <a href={mapsUrl(c)} target="_blank" rel="noopener noreferrer">
            {c.venueName}
          </a>
        </p>
      </div>
    </li>
  );
}

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const ICONS = {
  rings: (
    <svg viewBox="0 0 24 24" {...line}>
      <circle cx="9" cy="14" r="5.5" />
      <circle cx="15" cy="14" r="5.5" />
      <path d="M10 5l2-2.5L14 5l-2 2z" />
    </svg>
  ),
  glass: (
    <svg viewBox="0 0 24 24" {...line}>
      <path d="M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0z" />
      <path d="M12 12.5V20M8.5 20.5h7" />
    </svg>
  ),
  henna: (
    <svg viewBox="0 0 24 24" {...line}>
      <path d="M8 21v-7l-2.5-3.5a1.4 1.4 0 0 1 2.2-1.7L9 10V4.5a1.3 1.3 0 0 1 2.6 0V9V3.5a1.3 1.3 0 0 1 2.6 0V9V4.5a1.3 1.3 0 0 1 2.6 0V15a6 6 0 0 1-2 4.5V21" />
      <circle cx="12.6" cy="14.5" r="1.4" />
    </svg>
  ),
  music: (
    <svg viewBox="0 0 24 24" {...line}>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </svg>
  ),
  dinner: (
    <svg viewBox="0 0 24 24" {...line}>
      <path d="M4 15h16M5 15a7 7 0 0 1 14 0M12 8V6.5M3 18h18" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" {...line}>
      <path d="M12 3l2.4 5.6 6 .5-4.6 4 1.4 5.9L12 16l-5.2 3 1.4-5.9-4.6-4 6-.5z" />
    </svg>
  ),
};

function iconFor(c: Ceremony, i: number): keyof typeof ICONS {
  switch (c.kind) {
    case "contract":
    case "engagement":
      return "rings";
    case "henna":
    case "outia":
      return "henna";
    case "party":
      return "music";
    case "sabeh":
    case "hammam":
      return "star";
    default:
      return (["glass", "dinner", "star"] as const)[i % 3];
  }
}

function mapsUrl(c: Ceremony): string {
  const where = c.lat !== undefined && c.lng !== undefined ? `${c.lat},${c.lng}` : `${c.venueName} ${c.address ?? ""}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
}

function calendarUrl(c: Ceremony, locale: Locale, title: string): string {
  const start = new Date(c.startsAt);
  const end = c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 4 * 3600_000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${pickText(c.title, locale)} · ${title}`)}&dates=${fmt(start)}/${fmt(end)}&location=${encodeURIComponent(`${c.venueName}, ${c.address ?? ""}`)}`;
}
