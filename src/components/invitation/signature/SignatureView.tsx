import type { CSSProperties, ReactNode } from "react";
import { fontVar } from "@/app/i/fonts";
import { invitationTitle, type Ceremony, type VerseChoice } from "@/lib/content/schemas";
import { dirFor, formatDate, formatNumber, pickText, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { PublishedInvitation } from "@/lib/invitations/demo";
import { buildIcs } from "@/lib/ics";
import { couplePhoto, galleryPhotos } from "@/lib/invitations/photos";
import { mapsUrl, venuesOf } from "@/lib/invitations/venues";
import { monogramOf } from "@/lib/openings";
import { paletteVars, type FloraPiece, type SignatureStyle, type TemplateDefinition } from "@/lib/templates";
import { BISMILLAH, VERSES, verseReference } from "@/lib/verses";
import { songEmbed } from "@/lib/song";
import { findTrack, songFile, TRACK_AUTHOR, TRACK_LICENCE } from "@/lib/songs";
import { mabroukLink, normalisePhone } from "@/lib/whatsapp";
import { MabroukBox } from "../MabroukBox";
import { RsvpForm } from "../RsvpForm";
import { StoryMotion } from "../StoryMotion";
import { VersionWatcher } from "../VersionWatcher";
import { ReplayOpening } from "./ReplayOpening";
import { ScratchDate } from "./ScratchDate";
import { Emblem } from "./Emblem";
import { RevealArt } from "./RevealArt";
import { SignatureCountdown } from "./SignatureCountdown";
import { SignatureGate } from "./SignatureGate";
import { Ambient } from "./Ambient";
import { VelvetScene } from "./VelvetScene";
import { FrameScene } from "./FrameScene";
import { VellumScene } from "./VellumScene";
import { BrocadeScene } from "./BrocadeGate";
import { PaintedScene } from "./PaintedGate";
import { SealedScene } from "./SealedGate";
import { StitchedScene } from "./StitchedGate";
import { PenScene } from "./PenGate";
import { SongButton } from "./SongPlayer";
import s from "./signature.module.css";
import d from "./doors.module.css";

interface Props {
  invitation: PublishedInvitation;
  template: TemplateDefinition & { signature: SignatureStyle };
  locale: Locale;
  t: Dictionary["invitation"];
  preview?: boolean;
  /** Editor full-screen preview: the gate fills the screen as on the real link. */
  fullScreen?: boolean;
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
  fullScreen = false,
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
    ...(sg.foil ? { "--sg-foil-1": sg.foil[0], "--sg-foil-2": sg.foil[1], "--sg-foil-3": sg.foil[2] } : {}),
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
    ...(sg.real ? { "--real-paper": `url(${sg.real.paper})` } : {}),
    "--inv-heading": locale === "ar" ? "var(--tf-ruqaa)" : "var(--tf-pinyon)",
    "--inv-body": locale === "ar" ? "var(--tf-amiri)" : "var(--tf-cormorant)",
  } as CSSProperties;

  const couple = c.eventType === "wedding" || c.eventType === "engagement" ? c : undefined;
  const nameA = couple ? pickText(couple.partnerA, locale) : invitationTitle(c, locale);
  const nameB = couple ? pickText(couple.partnerB, locale) : "";
  const title = invitationTitle(c, locale);
  const conf = c.eventType === "conference" ? c : undefined;
  const guest = guestName;
  const age = c.eventType === "birthday" ? c.age : undefined;
  // One small ceremony of the wedding week (henna, hammam, outiya) names itself on the cover.
  const only = c.ceremonies.length === 1 ? c.ceremonies[0].kind : undefined;
  const kicker =
    c.eventType !== "conference" && c.eventType !== "birthday" && only === "henna"
      ? L.kickerHenna
      : c.eventType !== "conference" && c.eventType !== "birthday" && only === "hammam"
        ? L.kickerHammam
        : c.eventType !== "conference" && c.eventType !== "birthday" && only === "outia"
          ? L.kickerOutia
          : c.eventType === "engagement"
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
  // Each place has its own directions: the henna, the contract and the party are often in different halls.
  const venues = venuesOf(ceremonies);
  const verse: VerseChoice = (couple?.verse as VerseChoice | undefined) ?? sg.verse;
  const famA = couple?.familyA && pickText(couple.familyA, locale);
  const famB = couple?.familyB && pickText(couple.familyB, locale);
  const famLine = couple?.families && pickText(couple.families, locale);
  const message = c.message && pickText(c.message, locale);
  const notice = c.notice && pickText(c.notice, locale);
  const dressCodes = c.sections.dressCode
    ? [pickText(c.dressCode, locale), ...ceremonies.map((cer) => pickText(cer.dressCode, locale))].filter(Boolean)
    : [];
  const gifts = c.sections.gifts && c.eventType !== "conference" ? pickText(c.gifts, locale) : "";
  // A YouTube or SoundCloud link gets its own player: those sites do not allow a hidden one behind the opening.
  const track = c.song?.kind === "library" ? findTrack(c.song.track) : undefined;
  const songSrc = c.song?.kind === "link" ? songEmbed(c.song.url, c.song.startAt) : null;
  // Conferences answer through the organiser's registration link when there is one, otherwise with the RSVP form.
  const rsvpOn = c.sections.rsvp && !(c.eventType === "conference" && c.registrationUrl);
  const whatsappHref =
    rsvpOn && c.hostWhatsapp ? mabroukLink(c.hostWhatsapp, t.confirmText.replace("{title}", title)) : undefined;
  const phone = c.hostWhatsapp ? normalisePhone(c.hostWhatsapp) : "";
  // The editor preview has no address yet: its calendar file is made on the spot.
  const icsHref = preview
    ? `data:text/calendar;charset=utf-8,${encodeURIComponent(
        buildIcs({ slug: "preview", title, ceremonies, pick: (x) => pickText(x, locale), url: "" }),
      )}`
    : `/api/ics/${invitation.slug}?lang=${locale}`;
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
  // The heart of Sceau de minuit is part of its design: its foil is on until the host switches it off.
  const scratch = c.sections.scratchDate ?? Boolean(sg.heartDate);
  // the foil is drawn once, so the editor preview needs a new one when the date, language or colours change
  const scratchKey = `${template.code}-${invitation.paletteIndex}-${locale}-${dp?.numeric}`;
  const dateLine = dp && (
    <div className={s.dateline}>
      <span className={s.side}>{dp.weekday}</span>
      <span className={s.day}>{dp.day}</span>
      <span className={s.side}>{dp.month}</span>
    </div>
  );
  // Photographic templates (Dec 13 2026): the names and the date are printed on the object's card.
  const real = sg.real;
  const obj = real?.object;
  const print = (real ? couplePhoto(c.gallery) : undefined) ?? real?.photo;
  // The host's other photos (all of them when the template has no photo spot), in the gallery section.
  const moments = c.sections.gallery ? galleryPhotos(c.gallery, Boolean(real)) : [];
  const framed = sg.gate === "frame";
  // These openings print the date on their card: with a date to scratch, it waits under the foil of section 1a instead.
  const cardDate = dp && !(scratch && !sg.heartDate) ? `${dp.weekday} ${dp.day} ${dp.month} ${dp.year}` : undefined;
  const objectPlaque =
    framed && dp ? (
      <>
        {cardDate && <p className={s.frmPlaqueDate}>{cardDate}</p>}
        <p className={s.frmPlaquePlace}>{big!.venueName}</p>
      </>
    ) : undefined;
  const objectCard = obj ? (
    <>
      <p className={s.velKicker}>{kicker}</p>
      <p className={s.velNames}>
        <span className={s.foil}>{nameA}</span>
        {nameB && (
          <>
            <span className={s.velAmp}>{locale === "ar" ? "و" : "&"}</span>
            <span className={s.foil}>{nameB}</span>
          </>
        )}
      </p>
      {dp && !framed && (
        <>
          {cardDate && <p className={s.velDate}>{cardDate}</p>}
          <p className={s.velPlace}>{big!.venueName}</p>
        </>
      )}
    </>
  ) : undefined;

  // Brocart d'or (Dec 19 2026): the envelope opens onto a scene whose sky carries the names and the date; it is
  // also the first screen of the page, so the regular hero below keeps only the verse, families and message.
  const brocade = sg.gate === "brocade" ? sg.brocade : undefined;
  // Rivage peint (Dec 20 2026): the same card, written on the ivory panel of the painted frame
  const painted = sg.gate === "painted" ? sg.painted : undefined;
  const brocadeCard =
    brocade || painted ? (
      <>
        <p className={s.brcKicker}>{kicker}</p>
        <p className={s.brcNames}>
          <span className={s.foil}>{nameA}</span>
          {nameB && (
            <>
              <span className={s.brcAmp}>{locale === "ar" ? "و" : "&"}</span>
              <span className={s.foil}>{nameB}</span>
            </>
          )}
        </p>
        {dp && (
          <>
            {cardDate && <p className={s.brcDate}>{cardDate}</p>}
            <p className={s.brcPlace}>{big!.venueName}</p>
          </>
        )}
      </>
    ) : undefined;
  // Sceau de minuit (Dec 20 2026): the navy card in its baroque frame, as in Mohamed's Zareqia reel: a heart, the
  // kicker, each name with its own family under it (familyA is the groom's, nameA the bride's); the date waits under a gold heart further down
  const sealed = sg.gate === "sealed" ? sg.sealed : undefined;
  const heart = (
    <svg className={s.sldHeart} viewBox="0 0 24 22" aria-hidden>
      <path
        fill="currentColor"
        d="M12 21.5C10.6 20.2 1 13.7 1 7.2 1 3.8 3.6 1 6.8 1c2.3 0 4.1 1.3 5.2 3.2C13.1 2.3 14.9 1 17.2 1 20.4 1 23 3.8 23 7.2c0 6.5-9.6 13-11 14.3z"
      />
    </svg>
  );
  const sealedCard = sealed ? (
    <>
      {heart}
      <p className={s.brcKicker}>{kicker}</p>
      <p className={s.sldRule} aria-hidden>
        <i />
      </p>
      <p className={s.brcNames}>
        <span>
          <span className={s.foil}>{nameA}</span>
          {famB && <small className={s.sldFamily}>{famB}</small>}
        </span>
        {nameB && (
          <>
            <span className={s.brcAmp}>{locale === "ar" ? "و" : "&"}</span>
            <span>
              <span className={s.foil}>{nameB}</span>
              {famA && <small className={s.sldFamily}>{famA}</small>}
            </span>
          </>
        )}
      </p>
    </>
  ) : undefined;
  // Point de coeur (Dec 24 2026): the embroidered save-the-date; the date is sewn on the phone, stitch by stitch
  const stitched =
    sg.gate === "stitched"
      ? {
          mono,
          save: L.stitchSave,
          nameA,
          nameB,
          and: locale === "ar" ? "و" : "&",
          tagline: L.stitchTagline,
          date: cardDate && dp?.numeric,
          dateLabel: cardDate,
        }
      : undefined;
  // À la plume (Dec 25 2026): a quill, or a reed pen in Arabic, writes the whole invitation
  const penWords =
    sg.gate === "pen"
      ? {
          lead: L.penLead,
          nameA,
          nameB,
          and: locale === "ar" ? "و" : "&",
          event: only ? L.penJoy : c.eventType === "engagement" ? L.penEngagement : L.penWedding,
          date: cardDate,
          arabic: locale === "ar",
          ink: sg.penInk ?? sg.ink,
        }
      : undefined;
  const intro = !!obj || !!brocade || !!painted || !!sealed || !!stitched || !!penWords;
  const painting = sg.painting;

  // The visible tap hint doubles as the accessible name of the tap target: a door or a badge has no seal to touch.
  const gateHint =
    sg.gate === "stitched"
      ? L.touchNeedle
      : sg.gate === "pen"
        ? L.touchPen
      : sg.gate === "sealed"
        ? L.tapOpen
        : sg.tapHint === "envelope"
          ? L.touchEnvelope
          : sg.gate === "candles"
            ? L.touchCandles
            : sg.gate === "bottle"
              ? L.touchBottle
              : sg.gate === "badge"
                ? L.touchBadge
                : sg.gate === "film"
                  ? L.touchBox
                  : sg.gate === "frame"
                    ? L.touchFrame
                    : sg.gate === "vellum"
                      ? L.touchCard
                      : sg.gate === "portal" ||
                          sg.gate === "slide" ||
                          sg.gate === "trace" ||
                          ((sg.gate === "palace" || sg.gate === "door") && sg.bareDoor)
                        ? L.touchDoor
                        : sg.gate === "door" || sg.gate === "palace"
                          ? L.touchBow
                          : L.touchSeal;

  return (
    <div
      lang={locale}
      dir={dirFor(locale)}
      data-lang={locale}
      data-event={c.eventType}
      data-tone={sg.tone ?? "light"}
      data-upper={sg.fonts.upper ? "" : undefined}
      data-arch={sg.arch ? "" : undefined}
      data-real={real ? (obj ? "photo" : "drawn") : undefined}
      data-painted={painting ? (sg.painted?.split("/").pop() ?? "") : undefined}
      data-sealed={sealed ? "" : undefined}
      data-stitched={stitched ? "" : undefined}
      data-pen={penWords ? "" : undefined}
      className={s.root}
      style={sealed ? ({ ...style, "--sld-card": `url(${sealed}/card.webp)` } as CSSProperties) : style}
    >
      {real && (
        <div className={s.realBg} style={real.bg ? { backgroundImage: `url(${real.bg})` } : undefined} aria-hidden />
      )}
      {!preview && <VersionWatcher slug={invitation.slug} version={invitation.version} label={t.updated} />}
      {draftLabel}
      <SignatureGate
        kind={sg.gate ?? "gatefold"}
        petals={sg.petals}
        bypass={(preview && !showOpening) || sg.gate === "none"}
        contained={preview && !fullScreen}
        left={
          <>
            {sg.deco && sg.gate !== "slide" && <Deco side="start" />}
            <Flora pieces={sg.flora.coverLeft} eager />
          </>
        }
        right={
          <>
            {sg.deco && sg.gate !== "slide" && <Deco side="end" />}
            {sg.confetti && <Confetti seed={3} />}
            <Flora pieces={sg.flora.coverRight} eager />
          </>
        }
        top={
          <>
            {/* Mohamed (Dec 7): no names, family or date on the cover; they are revealed after the opening.
                Dec 10: no "Vous êtes invités" either; only the kicker, and the guest's name on a personal link. */}
            <p className={s.kicker}>{kicker}</p>
            {guest && (
              <>
                <p className={s.gateTo}>{L.to}</p>
                <p className={s.gateNames}>{guest}</p>
              </>
            )}
          </>
        }
        monogram={mono}
        palace={sg.palace}
        bareDoor={sg.bareDoor}
        portal={sg.portal}
        portalLight={sg.portalLight}
        portalExtra={sg.portalExtra}
        flames={sg.flames}
        doorArt={sg.doorArt}
        doorBox={sg.doorBox}
        objectArt={obj}
        objectCard={objectCard}
        objectPlaque={objectPlaque}
        objectPhoto={print}
        objectArea={real?.area}
        brocade={brocade}
        brocadeCard={sealedCard ?? brocadeCard}
        painted={painted}
        paintedInside={sg.paintedInside}
        sealed={sealed}
        stitched={stitched}
        pen={penWords}
        sealSrc={`/signature/seal-${sg.seal}.webp`}
        sealLabel={gateHint}
        hint={gateHint}
        skipLabel={t.skip}
        languages={languages}
        languageLabel={t.openingLabels.language}
        songUrl={songFile(c.song).url}
        songStart={songFile(c.song).startAt}
        song={songSrc}
        songLabels={{ title: L.songEyebrow, play: L.songPlay, stop: L.songStop, mute: L.songMute, unmute: L.songUnmute }}
      >
        {sg.ambient && !preview && <Ambient kind={sg.ambient} colors={sg.petals} folder={sg.portal} />}
        <StoryMotion className={s.page} idle={!preview}>
          {/* 0. Photographic object: the open envelope, the names printed on its card */}
          {obj && (
            <header className={`${s.section} ${s.objectHero}`}>
              {framed ? (
                <FrameScene folder={obj} phase="open" card={objectCard} plaque={objectPlaque} />
              ) : sg.gate === "vellum" && real?.area ? (
                <VellumScene folder={obj} phase="open" card={objectCard} area={real.area} />
              ) : (
                <VelvetScene folder={obj} phase="open" card={objectCard} />
              )}
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 0b. Brocart d'or: the scene the envelope opened onto, names in its sky */}
          {brocade && (
            <header className={s.brcHero}>
              <BrocadeScene folder={brocade} card={brocadeCard} />
              <span className={s.brcCue} aria-hidden />
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 0c. Rivage peint: the painted frame the envelope opened onto, names on its ivory panel */}
          {painted && (
            <header className={s.brcHero}>
              <PaintedScene folder={painted} card={brocadeCard} />
              <span className={s.brcCue} aria-hidden />
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 0d. Sceau de minuit: the navy card in its baroque frame the envelope opened onto */}
          {sealed && (
            <header className={s.sldHero}>
              <SealedScene folder={sealed} card={sealedCard} />
              <span className={s.brcCue} aria-hidden />
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 0e. Point de coeur: the embroidered card the camera stepped back from */}
          {stitched && (
            <header className={s.stcHero}>
              <StitchedScene words={stitched} />
              <span className={s.brcCue} aria-hidden />
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 0f. À la plume: the sheet the pen has just written */}
          {penWords && (
            <header className={s.penHero}>
              <PenScene words={penWords} />
              {other && !preview && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
            </header>
          )}
          {/* 1. Verse, families, names, date */}
          {sg.reveal ? (
            <>
              <header className={`${s.section} ${s.hero}`} data-reveal={sg.reveal.card ?? "light"}>
                {sg.reveal.bg ? (
                  <div
                    className={s.revealBg}
                    style={{ backgroundImage: `url(${sg.reveal.bg})`, backgroundPosition: sg.reveal.pos ?? "50% 50%" }}
                    aria-hidden
                  />
                ) : (
                  <>
                    {sg.scene && (
                      <div
                        className={s.heroScene}
                        style={{
                          backgroundImage: `url(/signature/flora/${sg.scene}.webp)`,
                          ...(sg.reveal.sceneOpacity ? { opacity: sg.reveal.sceneOpacity } : {}),
                        }}
                        data-strong={sg.reveal.sceneOpacity ? "" : undefined}
                        aria-hidden
                      />
                    )}
                    {sg.reveal.art && <RevealArt kind={sg.reveal.art} />}
                    <Flora pieces={sg.flora.heroTop} eager />
                  </>
                )}
                {other && !preview && (
                  <a
                    href={`?lang=${other}`}
                    hrefLang={other}
                    className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                  >
                    {other === "ar" ? "العربية" : "Français"}
                  </a>
                )}
                <div className={s.revealCard}>
                  {sg.emblem && <Emblem kind={sg.emblem} />}
                  {verse !== "none" && (
                    <p data-rv className={`${s.bism} ${s.foil}`} lang="ar" dir="rtl">
                      {BISMILLAH}
                    </p>
                  )}
                  {(famA || famB || famLine) && (
                    <p data-rv className={s.revealFamilies}>
                      {famA && famB
                        ? `${stripFamily(famA)} ${locale === "ar" ? "و" : "& "}${stripFamily(famB)}`
                        : famA || famB || famLine}
                    </p>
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
                      {scratch ? (
                        <div data-rv>
                          <ScratchDate key={scratchKey} label={L.scratch}>
                            {dateLine}
                            <p className={s.year}>{dp.year}</p>
                          </ScratchDate>
                        </div>
                      ) : (
                        <>
                          <div data-rv className={s.dateline}>
                            <span className={s.side}>{dp.weekday}</span>
                            <span className={s.day}>{dp.day}</span>
                            <span className={s.side}>{dp.month}</span>
                          </div>
                          <p data-rv className={s.year}>
                            {dp.year}
                          </p>
                        </>
                      )}
                      <p data-rv className={s.place}>
                        {[big!.venueName, big!.address].filter(Boolean).join(locale === "ar" ? "، " : ", ")}
                      </p>
                    </>
                  )}
                </div>
                {!sg.reveal.bg && <Flora pieces={sg.flora.heroBottom} eager />}
              </header>
              {verse !== "none" && verse !== "bismillah" && (
                <section data-rv className={`${s.section} ${s.verseSection}`}>
                  <p className={s.verse} lang="ar" dir="rtl">
                    {VERSES[verse].text}
                  </p>
                  <p className={s.verseRef}>{verseReference(verse, locale)}</p>
                  {!sg.deco && <Ornament harqus={sg.ornament === "harqus"} />}
                </section>
              )}
            </>
          ) : (
            <header className={`${s.section} ${s.hero}`} data-intro={intro ? "" : undefined}>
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
              {other && !preview && !intro && (
                <a
                  href={`?lang=${other}`}
                  hrefLang={other}
                  className={`${s.btn} ${s.langSwitch} absolute end-4 top-4 z-10 !px-3 !py-1.5 !text-xs`}
                >
                  {other === "ar" ? "العربية" : "Français"}
                </a>
              )}
              {sg.couple && (
                // eslint-disable-next-line @next/next/no-img-element -- a painted cut-out, first thing after the opening
                <img
                  className={s.heroCouple}
                  src={`/signature/flora/${sg.couple}.webp`}
                  alt=""
                  width={682}
                  height={760}
                />
              )}
              {sg.emblem && <Emblem kind={sg.emblem} />}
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
              {!sg.deco && <Ornament harqus={sg.ornament === "harqus"} />}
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
              {intro ? (
                <h1 className="sr-only">{[nameA, nameB].filter(Boolean).join(locale === "ar" ? " و " : " & ")}</h1>
              ) : (
                <h1 data-rv className={s.names}>
                  <span className={`${s.n} ${s.foil}`}>{nameA}</span>
                  {nameB && (
                    <>
                      <span className={s.amp}>{locale === "ar" ? "و" : "&"}</span>
                      <span className={`${s.n} ${s.foil}`}>{nameB}</span>
                    </>
                  )}
                </h1>
              )}
              {age !== undefined && (
                <p data-rv className={s.age}>
                  <span className={s.foil}>{formatNumber(age, locale)}</span>
                  <small>{locale === "ar" && age >= 3 && age <= 10 ? L.yearsFew : L.years}</small>
                </p>
              )}
              {dp && !intro && (
                <>
                  {scratch ? (
                    <div data-rv>
                      <ScratchDate key={scratchKey} label={L.scratch}>
                        {dateLine}
                        <p className={s.year}>{dp.year}</p>
                      </ScratchDate>
                    </div>
                  ) : (
                    <>
                      <div data-rv className={s.dateline}>
                        <span className={s.side}>{dp.weekday}</span>
                        <span className={s.day}>{dp.day}</span>
                        <span className={s.side}>{dp.month}</span>
                      </div>
                      <p data-rv className={s.year}>
                        {dp.year}
                      </p>
                    </>
                  )}
                  <p data-rv className={s.place}>
                    {[big!.venueName, big!.address].filter(Boolean).join(locale === "ar" ? "، " : ", ")}
                  </p>
                </>
              )}
              <Flora pieces={sg.flora.heroBottom} eager />
            </header>
          )}
          {/* 1a. The date to scratch, on the openings whose card would have shown it */}
          {intro && !sg.heartDate && scratch && dp && (
            <section data-rv className={`${s.section} ${s.scratchSection}`}>
              <p className={s.eyebrow}>{L.saveDate}</p>
              <ScratchDate key={scratchKey} label={L.scratch}>
                {dateLine}
                <p className={s.year}>{dp.year}</p>
              </ScratchDate>
            </section>
          )}
          {/* 1a. Sceau de minuit: the date under a gold heart to scratch, then confetti */}
          {sg.heartDate && dp && (
            <section data-rv className={`${s.section} ${s.sldDate}`}>
              <h2 className={s.sldForever}>{scratch ? L.scratchHeart : L.saveDate}</h2>
              <ScratchDate key={scratchKey} label={L.scratch} heart forever={L.forever} still={!scratch}>
                {dateLine}
                <p className={s.year}>{dp.year}</p>
              </ScratchDate>
              <p className={s.place}>
                {[big!.venueName, big!.address].filter(Boolean).join(locale === "ar" ? "، " : ", ")}
              </p>
            </section>
          )}
          {/* 1b. The couple's photo as a real print (realism brief: the photo always sits in an object) */}
          {real && print && (
            <section data-rv data-print="" className={`${s.section} ${s.printSection}`}>
              <figure className={s.print}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the host's photo (or the demo print) */}
                <img src={print} alt="" loading="lazy" decoding="async" />
              </figure>
              <Flora pieces={sg.flora.print ?? []} />
            </section>
          )}
          {/* no picture between the opening screen and the calendar (Mohamed, Dec 12) */}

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
              <div className={`${s.buttons} ${s.calButtons}`}>
                {ceremonies.length > 1 ? (
                  // a Google link adds one event only: the button unfolds one link per ceremony
                  <details className={s.calPick}>
                    <summary className={s.btn}>
                      <CalendarIcon />
                      {L.calendarGoogle}
                    </summary>
                    <ul>
                      {ceremonies.map((cer) => (
                        <li key={cer.id}>
                          <a href={calendarUrl(cer, locale, title)} target="_blank" rel="noopener noreferrer">
                            <span>{pickText(cer.title, locale)}</span>
                            <small>
                              {formatDate(new Date(cer.startsAt), locale, {
                                timeZone: cer.timezone,
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                                hourCycle: "h23",
                              })}
                            </small>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <a className={s.btn} href={calendarUrl(big, locale, title)} target="_blank" rel="noopener noreferrer">
                    <CalendarIcon />
                    {L.calendarGoogle}
                  </a>
                )}
                <a className={s.btn} href={icsHref} download="invitation.ics">
                  <CalendarIcon />
                  {L.calendarApple}
                </a>
              </div>
            </section>
          )}

          {/* 3. Programme */}
          {c.sections.programme && ceremonies.length > (conf?.agenda.length ? 1 : 0) && (
            <section data-rv className={`${s.section} ${s.programme}`}>
              <Flora pieces={sg.flora.programme} />
              <p className={s.eyebrow}>{L.programmeEyebrow}</p>
              <h2 className={s.title}>{L.programme}</h2>
              <div className={d.vineWrap}>
                {sg.vine && <VineLine flower={sg.vine[0]} />}
                <ol className={`${s.timeline} ${sg.vine ? d.vineTimeline : ""}`}>
                  {ceremonies.map((cer, i) => (
                    <ProgrammeItem
                      key={cer.id}
                      ceremony={cer}
                      locale={locale}
                      showDay={new Set(ceremonies.map((x) => x.startsAt.slice(0, 10))).size > 1}
                      icon={
                        sg.vine ? (
                          <VineBloom src={sg.vine[i % sg.vine.length]} i={i} />
                        ) : painting?.icons ? (
                          // eslint-disable-next-line @next/next/no-img-element -- a small oil-painted icon
                          <img
                            className={s.pntIcon}
                            src={`${painting.icons}/${iconFor(cer, i)}.webp`}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          ICONS[iconFor(cer, i)]
                        )
                      }
                      bare={!!sg.vine}
                    />
                  ))}
                </ol>
              </div>
            </section>
          )}

          {/* 4. Every place of the programme, each with its own directions */}
          {venues.length > 0 && c.sections.map && (
            <section data-rv className={`${s.section} ${s.venue}`}>
              {painting && <span className={s.pntFrame} aria-hidden />}
              <Ornament diamond harqus={sg.ornament === "harqus"} />
              <p className={s.eyebrow}>{venues.length > 1 ? L.venuesEyebrow : L.venueEyebrow}</p>
              <h2 className={s.title}>{L.venue}</h2>
              {venues.map(({ place, ceremonies: held }) => (
                <div key={held[0].id} className={venues.length > 1 ? s.venueStop : undefined}>
                  {venues.length > 1 && (
                    <p className={s.venueFor}>
                      {[...new Set(held.map((cer) => pickText(cer.title, locale)))].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <p className={s.venueName}>{place.venueName}</p>
                  {place.address && <p className={s.venueAddress}>{place.address}</p>}
                  <div className={s.buttons}>
                    <a
                      className={`${s.btn} ${s.btnSolid}`}
                      href={mapsUrl(place)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={venues.length > 1 ? `${t.directions} · ${place.venueName}` : undefined}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {t.directions}
                    </a>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 4b. Conference: agenda, speakers, registration */}
          {conf && c.sections.programme && conf.agenda.length > 0 && (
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

          {/* 4c. The host's photos, as small prints */}
          {moments.length > 0 && (
            <section data-rv className={`${s.section} ${s.moments}`}>
              <p className={s.eyebrow}>{L.momentsEyebrow}</p>
              <h2 className={s.title}>{L.moments}</h2>
              <ul className={s.momentsGrid} data-count={moments.length}>
                {moments.map((url) => (
                  <li key={url} className={s.momentPrint}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the host's own photo */}
                    <img src={url} alt="" loading="lazy" decoding="async" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 4d. The host's song, from YouTube or SoundCloud */}
          {songSrc && (
            <section data-rv className={`${s.section} ${s.song}`}>
              <p className={s.eyebrow}>{L.songEyebrow}</p>
              <SongButton label={L.songPlay} />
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

          {/* 5b. Good to know: a practical note from the host (no children, parking...) */}
          {notice && (
            <section data-rv className={`${s.section} ${s.notice}`}>
              <p className={s.eyebrow}>{L.noticeEyebrow}</p>
              <p className={s.noticeText}>{notice}</p>
            </section>
          )}

          {/* 5c. Gifts: the host's own words */}
          {gifts && (
            <section data-rv className={`${s.section} ${s.notice}`}>
              <p className={s.eyebrow}>{L.giftsEyebrow}</p>
              <p className={s.noticeText}>{gifts}</p>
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
          {c.sections.mabrouk && c.eventType !== "conference" && c.hostWhatsapp && (
            <MabroukBox
              hostPhone={c.hostWhatsapp}
              eyebrow={t.mabroukEyebrow}
              title={t.mabroukTitle}
              placeholder={t.mabroukPlaceholder}
              sendLabel={t.mabroukSend}
              nameLabel={t.rsvpName}
            />
          )}

          {/* 6b. Contact: the host's number, to write or to call */}
          {c.sections.contact && phone && (
            <section data-rv className={`${s.section} ${s.contact}`}>
              <p className={s.eyebrow}>{L.contactEyebrow}</p>
              <h2 className={s.title}>{L.contact}</h2>
              <div className={s.buttons}>
                <a className={s.btn} href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
                <a className={s.btn} href={`tel:+${phone}`}>
                  {L.call}
                </a>
              </div>
            </section>
          )}

          {/* 7. Closing */}
          {sg.strip && <Strip name={sg.strip} flip soft={sg.stripSoft} />}
          <footer className={`${s.section} ${s.closing}`}>
            <Ornament harqus={sg.ornament === "harqus"} />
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
            {!preview && sg.gate !== "none" && <ReplayOpening label={L.replay} />}
            {track && (
              // the licence of the suggested songs asks for the author's name beside the music
              <p className={s.songCredit} dir="ltr">
                ♪ <a href={track.page}>{track.title}</a>, {TRACK_AUTHOR},{" "}
                <a href={TRACK_LICENCE.url}>{TRACK_LICENCE.name}</a>
              </p>
            )}
            <Flora pieces={sg.flora.closing} />
          </footer>
        </StoryMotion>
      </SignatureGate>
    </div>
  );
}

function Flora({ pieces, eager = false }: { pieces: FloraPiece[]; eager?: boolean }) {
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
          style={
            {
              width: p.w,
              top: p.top,
              bottom: p.bottom,
              left: p.left,
              right: p.right,
              filter: p.filter,
              "--r": `${p.rot}deg`,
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
    if (kind === "harqus") return `M${P(x0, y0)}H${P(x1)}V${P(y1)}H${P(x0)}Z`;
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
      <path className={s.calLine} pathLength={1} d={shape(0)} />
      <path className={s.calLine2} pathLength={1} d={shape(7)} />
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
      {kind === "harqus" && (
        <>
          {[
            [10, 22, 1, 1],
            [350, 22, -1, 1],
            [10, 410, 1, -1],
            [350, 410, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <g key={i} className={s.calCrest} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
              <path d="M14 14l9-9 9 9-9 9z" fill="none" />
              <path d="M20 14l3-3 3 3-3 3z" />
              <path d="M38 6l5 4-5 4M46 6l5 4-5 4M6 38l4 5 4-5M6 46l4 5 4-5" fill="none" />
            </g>
          ))}
          {crest(12, true)}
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
      {/* sized (the drawings are 2:1), so the page keeps its height when the picture arrives */}
      {/* eslint-disable-next-line @next/next/no-img-element -- transparent watercolour, sized in CSS */}
      <img src={`/signature/flora/${name}.webp`} alt="" width={1100} height={550} loading="lazy" decoding="async" />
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

function Ornament({ diamond = false, harqus = false }: { diamond?: boolean; harqus?: boolean }) {
  if (harqus) return <HarqusBand />;
  return (
    <svg data-rv className={s.orn} viewBox="0 0 180 18" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden>
      {diamond ? (
        <>
          <path pathLength={1} d="M2 9h70M108 9h70" />
          <path pathLength={1} d="M90 2l7 7-7 7-7-7z" />
        </>
      ) : (
        <>
          <path pathLength={1} d="M2 9h62M116 9h62" />
          <path pathLength={1} d="M70 9c6-7 14-7 20 0 6 7 14 7 20 0-6-7-14-7-20 0-6 7-14 7-20 0z" />
          <circle cx="90" cy="9" r="2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/**
 * Band of harqus, the dotted geometric lines Tunisian brides draw with henna (lozenges, chevrons, crosses and
 * dots), traced in gold. It draws itself when it scrolls into view (Fil d'or, Nuit du henné).
 */
function HarqusBand() {
  const side = (
    <>
      <path pathLength={1} d="M8 13H52" />
      <path pathLength={1} d="M56 13l6-6 6 6-6 6z" />
      <path pathLength={1} d="M74 7l6 6-6 6M84 7l6 6-6 6" />
      <path pathLength={1} d="M96 13h14M103 6v14" />
      <path pathLength={1} d="M116 13l8-9 8 9-8 9z" />
      <path pathLength={1} d="M138 9l5 4-5 4" />
    </>
  );
  const dots = [20, 30, 40, 62, 103, 124];
  return (
    <svg
      data-rv
      className={`${s.orn} ${s.harqus}`}
      viewBox="0 0 360 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden
    >
      {side}
      <g transform="matrix(-1 0 0 1 360 0)">{side}</g>
      <path pathLength={1} d="M164 13l16-12 16 12-16 12z" />
      <path pathLength={1} d="M172 13l8-6 8 6-8 6z" />
      <g fill="currentColor" stroke="none">
        <circle cx="180" cy="13" r="1.8" />
        {dots.flatMap((x) => [
          <circle key={`a${x}`} className={s.hdot} cx={x} cy={x === 62 || x === 124 || x === 103 ? 13 : 8} r="1.2" />,
          <circle
            key={`b${x}`}
            className={s.hdot}
            cx={360 - x}
            cy={x === 62 || x === 124 || x === 103 ? 13 : 8}
            r="1.2"
          />,
        ])}
        <circle cx="152" cy="13" r="1.4" />
        <circle cx="208" cy="13" r="1.4" />
      </g>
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

/* eslint-disable @next/next/no-img-element -- photo cut-outs (Canva), sized by CSS like the other flora */
/** The vine of the programme: it grows down from the first event to the last when the section comes in. */
function VineLine({ flower }: { flower: string }) {
  return (
    <div className={d.vine} aria-hidden data-rv>
      <img className={d.vineStem} src="/signature/flora/ph-vine.webp" alt="" loading="lazy" />
      <img className={d.vineBud} src={`/signature/flora/${flower}.webp`} alt="" loading="lazy" />
    </div>
  );
}
/** A flower of the template blooming on the vine, in place of the icon circle. */
function VineBloom({ src, i }: { src: string; i: number }) {
  return (
    <img
      className={d.vineBloom}
      src={`/signature/flora/${src}.webp`}
      alt=""
      loading="lazy"
      style={{ "--i": i } as CSSProperties}
      data-flip={i % 2 ? "" : undefined}
    />
  );
}
/* eslint-enable @next/next/no-img-element */

function ProgrammeItem({
  ceremony: c,
  locale,
  showDay,
  icon,
  bare,
}: {
  ceremony: Ceremony;
  locale: Locale;
  showDay: boolean;
  icon: ReactNode;
  bare?: boolean;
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
      <span className={bare ? `${s.icon} ${d.vineIcon}` : s.icon} aria-hidden>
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

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4" strokeLinecap="round" />
    </svg>
  );
}

function calendarUrl(c: Ceremony, locale: Locale, title: string): string {
  const start = new Date(c.startsAt);
  const end = c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 4 * 3600_000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${pickText(c.title, locale)} · ${title}`)}&dates=${fmt(start)}/${fmt(end)}&location=${encodeURIComponent([c.venueName, c.address].filter(Boolean).join(", "))}`;
}
