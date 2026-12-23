"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { publishChanges, saveDraft, type PublishState } from "@/lib/actions/invitations";
import { importLocalDraft } from "@/lib/invitations/local-photos";
import {
  CEREMONY_KINDS,
  EVENT_TYPES,
  logoUrl as logoSchema,
  VERSE_CHOICES,
  type Ceremony,
  type EventTypeKey,
  invitationTitle,
  type InvitationContent,
  type VerseChoice,
  SECTION_KEYS,
} from "@/lib/content/schemas";
import type { Locale } from "@/lib/i18n/config";
import { DRESS_PRESETS, GIFT_PRESETS, MESSAGE_PRESETS, NOTICE_PRESETS, type Preset } from "@/lib/presets";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { listIssues, maxCeremonies, switchEventType } from "@/lib/invitations/editor-logic";
import {
  isDefaultStart,
  isoToLocalInput,
  LOCAL_DRAFT_KEY,
  localInputToIso,
  newCeremony,
  newId,
  type EditorDraft,
} from "@/lib/invitations/draft";
import { publishKey } from "@/lib/invitations/publish-key";
import { galleryPhotos } from "@/lib/invitations/photos";
import { defaultOpening, resolveOpening } from "@/lib/openings";
import { DRAFT, moveWanted, readWanted, writeWanted } from "@/lib/payments/wanted";
import { siteUrl } from "@/lib/site/url";
import { slugify } from "@/lib/slug";
import { songEmbed } from "@/lib/song";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { templateName } from "@/lib/templates/names";
import { useScrollLock } from "@/lib/useScrollLock";
import { OpeningPicker } from "./OpeningPicker";
import { PaidOptions } from "./PaidOptions";
import { PhotoField } from "./PhotoField";
import { shownPhotos, usePhotoResolver } from "./usePhotoUrls";

// The invitation itself is heavy: a phone fetches it when the host asks for the preview.
const InvitationView = dynamic(() => import("@/components/invitation/InvitationView").then((m) => m.InvitationView), {
  ssr: false,
});

/** Tailwind's `lg`: the preview stands beside the form. Smaller screens show it on demand. */
const WIDE = "(min-width: 64rem)";
const watchWide = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

type Mode = { kind: "local" } | { kind: "cloud"; id: string; publish?: PublishState };
type PublishUi = "idle" | "publishing" | "published" | "error" | "incomplete" | "plan_limit";
type SaveState = "idle" | "saving" | "savedLocal" | "savedCloud" | "error";
type Step = "details" | "ceremonies" | "design" | "options";
type I18n = { fr?: string; ar?: string };

/** Sections that only make sense for a family celebration: hidden from the options of a conference. */
const WEDDING_ONLY_SECTIONS = new Set<string>(["gifts", "mabrouk"]);

interface Props {
  locale: Locale;
  t: Dictionary["editor"];
  tInvitation: Dictionary["invitation"];
  tPricing: Dictionary["pricing"];
  initial: EditorDraft;
  mode: Mode;
  signedIn: boolean;
}

const STEPS: Step[] = ["details", "ceremonies", "design", "options"];
const SAVE_DELAY_MS = 1200;

/**
 * Invitation editor (M3): a form driven by the event type, with a live preview that renders the
 * real invitation component. Before sign-in the draft lives in this browser (localStorage); once
 * the invitation exists in the account it autosaves to Supabase.
 */
export function InvitationEditor({ locale, t, tInvitation, tPricing, initial, mode: initialMode, signedIn }: Props) {
  const [draft, setDraft] = useState<EditorDraft>(initial);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState<Step>("details");
  const stepBar = useRef<HTMLElement>(null);
  const stepNo = STEPS.indexOf(step);
  /** Previous and next: the new step starts at its top, with its name in sight in the bar. */
  const goTo = (i: number) => {
    setStep(STEPS[i]);
    const tab = stepBar.current?.children[i] as HTMLElement | undefined;
    tab?.focus({ preventScroll: true });
    requestAnimationFrame(() => tab?.scrollIntoView({ block: "start", inline: "nearest" }));
  };
  const [save, setSave] = useState<SaveState>("idle");
  const [showPreview, setShowPreview] = useState(false);
  const wide = useSyncExternalStore(
    watchWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  /** Bumped to replay the opening in the phone preview (0 = show the open invitation). */
  const [openingRun, setOpeningRun] = useState(0);
  /**
   * Full-screen preview that plays the opening first, exactly as a guest gets it (Mohamed, Dec 16: "Voir
   * l'aperçu" showed only the open template). The openings are laid out for a whole screen (door, envelope,
   * frame...), so they play here rather than inside the small phone frame. Bumped to replay; 0 = closed.
   */
  const [fullRun, setFullRun] = useState(0);
  useScrollLock(fullRun > 0);
  useEffect(() => {
    if (!fullRun) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullRun(0);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullRun]);
  const [publishedKey, setPublishedKey] = useState(
    initialMode.kind === "cloud" ? (initialMode.publish?.publishedKey ?? null) : null,
  );
  const [publishUi, setPublishUi] = useState<PublishUi>("idle");
  const first = useRef(true);
  /** Language shown in the preview once the host picked one; until then the site's own language. */
  const [previewLang, setPreviewLang] = useState<"fr" | "ar" | null>(null);
  /** Link the host would like to buy (undefined = the free automatic one). */
  const [link, setLink] = useState<string>();
  const [wantsVideo, setWantsVideo] = useState(false);
  const optionsId = mode.kind === "cloud" ? mode.id : DRAFT;
  useEffect(() => {
    const wanted = readWanted(optionsId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setLink(wanted.link);
    setWantsVideo(Boolean(wanted.video));
  }, [optionsId]);
  const chooseLink = (value: string | undefined) => {
    setLink(value);
    writeWanted(optionsId, { link: value, video: wantsVideo });
  };
  const chooseVideo = (value: boolean) => {
    setWantsVideo(value);
    writeWanted(optionsId, { link, video: value });
  };

  const template = getTemplate(draft.templateCode) ?? TEMPLATES[0];
  const c = draft.content;
  const issues = useMemo(() => listIssues(c), [c]);
  const resolvePhoto = usePhotoResolver(c.gallery);

  // Autosave: browser first, account when the invitation exists there.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(async () => {
      if (mode.kind === "local") {
        try {
          localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(draft));
          setSave("savedLocal");
        } catch {
          setSave("error");
        }
        return;
      }
      setSave("saving");
      const res = await saveDraft(mode.id, draft);
      setSave(res.ok ? "savedCloud" : "error");
    }, SAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [draft, mode]);

  const update = (fn: (content: InvitationContent) => InvitationContent) =>
    setDraft((d) => ({ ...d, content: fn(structuredClone(d.content)), updatedAt: new Date().toISOString() }));

  async function moveToAccount() {
    setSave("saving");
    const res = await importLocalDraft(draft);
    if (res.ok) {
      try {
        localStorage.removeItem(LOCAL_DRAFT_KEY);
      } catch {}
      // The photos kept on this device are now uploaded: their URLs replace the local refs.
      const gallery = res.data.draft.content.gallery;
      setDraft((d) => ({ ...d, content: { ...d.content, gallery } }));
      moveWanted(DRAFT, res.data.id);
      setMode({ kind: "cloud", id: res.data.id });
      window.history.replaceState(null, "", `/${locale}/compte/invitations/${res.data.id}`);
      setSave("savedCloud");
    } else setSave("error");
  }

  const live = mode.kind === "cloud" && mode.publish?.status === "live" ? mode.publish : null;
  const currentKey = useMemo(
    () =>
      live
        ? publishKey({ templateCode: draft.templateCode, paletteIndex: draft.paletteIndex, content: draft.content })
        : "",
    [live, draft.templateCode, draft.paletteIndex, draft.content],
  );
  const unpublished = Boolean(live) && currentKey !== publishedKey;

  async function publish() {
    if (mode.kind !== "cloud") return;
    setPublishUi("publishing");
    const res = await publishChanges(mode.id, draft);
    if (res.ok) {
      setPublishedKey(currentKey);
      setSave("savedCloud");
      setPublishUi("published");
    } else setPublishUi(res.error === "incomplete" || res.error === "plan_limit" ? res.error : "error");
  }

  const langs = c.languages;
  const photoSpot = Boolean(template.signature?.real);
  // The address guests will see: the chosen link, else the one made when the invitation is saved.
  const names = slugify(invitationTitle(c, "fr")) || slugify(invitationTitle(c, "ar"));
  const publishState = mode.kind === "cloud" ? mode.publish : undefined;
  const ownsLink = Boolean(publishState?.addons.includes("custom_link"));
  const wantsLink = !ownsLink && link !== undefined;
  const address = wantsLink ? slugify(link) || "…" : (publishState?.slug ?? `${names || "invitation"}-…`);
  const host = siteUrl().replace(/^https?:\/\//, "");
  const draftInvitation = {
    slug: "preview",
    templateCode: template.code,
    paletteIndex: draft.paletteIndex,
    status: "draft" as const,
    version: 0,
    // Photos still on this device show through object URLs.
    content: { ...c, gallery: shownPhotos(c.gallery, resolvePhoto) },
  };
  const previewLocale =
    previewLang && langs.includes(previewLang) ? previewLang : langs.includes(locale) ? locale : langs[0];
  const preview = (
    <div className="guest-tokens mx-auto h-[720px] w-[360px] max-w-full overflow-y-auto rounded-[2.6rem] border-[10px] border-surface shadow-[0_40px_80px_rgb(14_27_51/0.2)] ring-1 ring-nuit/5 [transform:translateZ(0)]">
      <InvitationView
        key={openingRun}
        preview
        showOpening={openingRun > 0}
        invitation={draftInvitation}
        template={template}
        locale={previewLocale}
        t={tInvitation}
      />
    </div>
  );

  const sectionOn = (key: (typeof SECTION_KEYS)[number]) =>
    key === "scratchDate" ? (c.sections.scratchDate ?? Boolean(template.signature?.heartDate)) : Boolean(c.sections[key]);
  /** Why a ticked section does not show yet. */
  const sectionHint = (key: (typeof SECTION_KEYS)[number]): string | undefined => {
    if ((key === "mabrouk" || key === "contact") && !c.hostWhatsapp) return t.sectionHints.phone;
    if (key === "gallery" && !galleryPhotos(c.gallery, photoSpot).length)
      return c.gallery.length ? t.sectionHints.gallerySpot : t.sectionHints.gallery;
    if ((key === "dressCode" || key === "gifts") && !hasText(c[key])) return t.sectionHints.text;
    if (key === "rsvp" && c.eventType === "conference" && c.registrationUrl) return t.sectionHints.registration;
    return undefined;
  };

  return (
    // pb-28 below lg: the floating "Voir l'aperçu" button must never sit on the last field
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-28 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
        <div className="flex items-center gap-3 text-sm">
          <SaveBadge state={save} t={t} />
          {mode.kind === "cloud" && !live && mode.publish && (
            <Link
              href={`/${locale}/compte/invitations/${mode.id}/paiement`}
              className="rounded-full bg-bleu px-4 py-2 text-on-accent"
            >
              {t.publish.getLink}
            </Link>
          )}
          {live && (
            <>
              <a href={`/${live.slug}`} target="_blank" rel="noreferrer" className="text-bleu underline">
                {t.publish.viewLive}
              </a>
              <button
                type="button"
                onClick={publish}
                disabled={!unpublished || publishUi === "publishing"}
                className="rounded-full bg-bleu px-4 py-2 text-on-accent disabled:bg-nuit/20 disabled:text-nuit/60"
              >
                {publishUi === "publishing"
                  ? t.publish.publishing
                  : unpublished
                    ? t.publish.button
                    : t.publish.upToDate}
              </button>
            </>
          )}
          {mode.kind === "local" &&
            (signedIn ? (
              <button type="button" onClick={moveToAccount} className="btn btn-primary !min-h-10 !py-2 text-sm">
                {t.saveToAccount}
              </button>
            ) : (
              <Link
                href={`/${locale}/connexion?mode=inscription&next=${encodeURIComponent(`/${locale}/creer?import=1`)}`}
                className="btn btn-primary !min-h-10 !py-2 text-sm"
              >
                {t.saveToAccount}
              </Link>
            ))}
        </div>
      </div>

      {live && (publishUi !== "idle" || unpublished) && publishUi !== "publishing" && (
        <p
          role="status"
          className={`mt-3 rounded-xl p-3 text-sm ${publishUi === "published" && !unpublished ? "bg-ecume" : publishUi === "idle" || publishUi === "published" ? "bg-ciel/30" : "bg-red-50 text-red-800"}`}
        >
          {publishUi === "published" && !unpublished
            ? t.publish.done
            : publishUi === "idle" || publishUi === "published"
              ? t.publish.pending
              : t.publish.errors[publishUi]}
        </p>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* min-w-0: the scrolling step bar must not widen the grid column past the phone screen */}
        <div className={`min-w-0 ${showPreview ? "hidden lg:block" : ""}`}>
          <nav ref={stepBar} className="no-scrollbar glass flex gap-1 overflow-x-auto rounded-full p-1.5" aria-label={t.title}>
            {STEPS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                aria-current={step === s ? "step" : undefined}
                className={`flex min-h-10 shrink-0 scroll-mt-28 items-center gap-2 rounded-full ps-1.5 pe-4 text-sm font-medium transition-colors ${step === s ? "bg-nuit text-on-accent" : "text-nuit hover:bg-surface"}`}
              >
                <span
                  aria-hidden
                  className={`grid size-7 place-items-center rounded-full text-xs ${step === s ? "bg-lagune text-on-accent" : "bg-ecume text-lagune"}`}
                >
                  {i + 1}
                </span>
                {t.steps[s]}
              </button>
            ))}
          </nav>

          <div className="card-soft mt-6 space-y-6 p-5 sm:p-8">
            {step === "details" && (
              <>
                <Field label={t.eventType}>
                  <select
                    className={inputCls}
                    value={c.eventType}
                    onChange={(e) => update((old) => switchEventType(old, e.target.value as EventTypeKey))}
                  >
                    {EVENT_TYPES.filter((et) => template.eventTypes.includes(et)).map((et) => (
                      <option key={et} value={et}>
                        {t.eventTypes[et]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t.languages}>
                  <select
                    className={inputCls}
                    value={langs.join(",")}
                    onChange={(e) => {
                      const next = e.target.value.split(",") as ("fr" | "ar")[];
                      update((old) => ({ ...old, languages: next }));
                      setPreviewLang(next[0]); // the language guests get first
                    }}
                  >
                    <option value="fr,ar">{t.bothFrFirst}</option>
                    <option value="ar,fr">{t.bothArFirst}</option>
                    <option value="fr">{t.frOnly}</option>
                    <option value="ar">{t.arOnly}</option>
                  </select>
                </Field>
                {c.eventType === "conference" ? (
                  <ConferenceDetails content={c} langs={langs} t={t} update={update} />
                ) : c.eventType === "birthday" ? (
                  <>
                    <BiText
                      label={t.celebrant}
                      value={c.celebrant}
                      langs={langs}
                      t={t}
                      onChange={(v) => update((o) => ({ ...o, celebrant: v }) as InvitationContent)}
                    />
                    <Field label={t.age}>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={130}
                        className={inputCls}
                        value={c.age ?? ""}
                        onChange={(e) =>
                          update(
                            (o) =>
                              ({
                                ...o,
                                age: e.target.value === "" ? undefined : Number(e.target.value),
                              }) as InvitationContent,
                          )
                        }
                      />
                    </Field>
                  </>
                ) : (
                  <>
                    <BiText
                      label={c.eventType === "engagement" ? t.partnerAEngagement : t.partnerA}
                      value={c.partnerA}
                      langs={langs}
                      t={t}
                      onChange={(v) => update((o) => ({ ...o, partnerA: v }) as InvitationContent)}
                    />
                    <BiText
                      label={c.eventType === "engagement" ? t.partnerBEngagement : t.partnerB}
                      value={c.partnerB}
                      langs={langs}
                      t={t}
                      onChange={(v) => update((o) => ({ ...o, partnerB: v }) as InvitationContent)}
                    />
                    {template.layout === "signature" ? (
                      <>
                        <BiText
                          label={t.familyA}
                          value={c.familyA ?? {}}
                          langs={langs}
                          t={t}
                          onChange={(v) => update((o) => ({ ...o, familyA: v }) as InvitationContent)}
                        />
                        <BiText
                          label={t.familyB}
                          value={c.familyB ?? {}}
                          langs={langs}
                          t={t}
                          onChange={(v) => update((o) => ({ ...o, familyB: v }) as InvitationContent)}
                        />
                        <p className="-mt-2 text-xs text-nuit/60">{t.familiesHint}</p>
                        <Field label={t.verse.title}>
                          <select
                            className={inputCls}
                            value={c.verse ?? template.signature?.verse ?? "none"}
                            onChange={(e) =>
                              update((o) => ({ ...o, verse: e.target.value as VerseChoice }) as InvitationContent)
                            }
                          >
                            {VERSE_CHOICES.map((v) => (
                              <option key={v} value={v}>
                                {t.verse.options[v]}
                              </option>
                            ))}
                          </select>
                          <span className="mt-1 block text-xs text-nuit/60">{t.verse.hint}</span>
                        </Field>
                      </>
                    ) : (
                      <BiText
                        label={t.families}
                        value={c.families ?? {}}
                        langs={langs}
                        t={t}
                        onChange={(v) => update((o) => ({ ...o, families: v }) as InvitationContent)}
                      />
                    )}
                  </>
                )}
                <BiText
                  label={t.message}
                  value={c.message ?? {}}
                  langs={langs}
                  t={t}
                  multiline
                  onChange={(v) => update((o) => ({ ...o, message: v }))}
                />
                <Presets
                  label={t.presets.title}
                  names={t.presets.message}
                  presets={MESSAGE_PRESETS[c.eventType] ?? []}
                  onPick={(p) => update((o) => ({ ...o, message: { fr: p.fr, ar: p.ar } }))}
                />
                {c.eventType !== "conference" && (
                  <>
                    <BiText
                      label={t.notice}
                      value={c.notice ?? {}}
                      langs={langs}
                      t={t}
                      multiline
                      onChange={(v) => update((o) => ({ ...o, notice: v.fr || v.ar ? v : undefined }))}
                    />
                    <Presets
                      label={t.presets.title}
                      names={t.presets.notice}
                      presets={NOTICE_PRESETS}
                      onPick={(p) =>
                        update((o) => ({
                          ...o,
                          // a second pick adds a line instead of replacing the first
                          notice:
                            o.notice?.fr || o.notice?.ar
                              ? {
                                  fr: [o.notice.fr, p.fr].filter(Boolean).join("\n"),
                                  ar: [o.notice.ar, p.ar].filter(Boolean).join("\n"),
                                }
                              : { fr: p.fr, ar: p.ar },
                        }))
                      }
                    />
                  </>
                )}
              </>
            )}

            {step === "ceremonies" && (
              <>
                {c.eventType === "conference" && <h2 className="text-base font-semibold">{t.whereWhen}</h2>}
                {c.ceremonies.map((cer, i) => (
                  <CeremonyFields
                    key={cer.id}
                    ceremony={cer}
                    eventType={c.eventType}
                    langs={langs}
                    t={t}
                    canRemove={c.ceremonies.length > 1}
                    onChange={(next) =>
                      update((o) => ({ ...o, ceremonies: o.ceremonies.map((x, j) => (j === i ? next : x)) }))
                    }
                    onRemove={() => update((o) => ({ ...o, ceremonies: o.ceremonies.filter((_, j) => j !== i) }))}
                  />
                ))}
                {c.ceremonies.length < maxCeremonies(c.eventType) && (
                  <button
                    type="button"
                    className="min-h-11 rounded-full border border-dashed border-bleu px-4 py-2 text-sm font-medium text-bleu hover:bg-ecume"
                    onClick={() =>
                      update((o) => ({
                        ...o,
                        ceremonies: [
                          ...o.ceremonies,
                          newCeremony(
                            o.eventType === "wedding"
                              ? "henna"
                              : o.eventType === "conference"
                                ? "conference"
                                : "custom",
                          ),
                        ],
                      }))
                    }
                  >
                    + {t.addCeremony}
                  </button>
                )}
                {c.eventType === "conference" && (
                  <>
                    <AgendaFields content={c} langs={langs} t={t} update={update} />
                    <SpeakerFields content={c} langs={langs} t={t} update={update} />
                  </>
                )}
              </>
            )}

            {step === "design" && (
              <>
                <Field label={t.template}>
                  <select
                    className={inputCls}
                    value={draft.templateCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      const hasSpot = Boolean(getTemplate(code)?.signature?.real);
                      setDraft((d) => ({
                        ...d,
                        templateCode: code,
                        paletteIndex: 0,
                        // The couple photo moves to the gallery of a template without a photo spot: show it there.
                        content: {
                          ...d.content,
                          sections: showsNewPhotos(d.content.gallery, photoSpot, d.content.gallery, hasSpot)
                            ? { ...d.content.sections, gallery: true }
                            : d.content.sections,
                        },
                      }));
                    }}
                  >
                    {TEMPLATES.filter((tp) => tp.eventTypes.includes(c.eventType)).map((tp) => (
                      <option key={tp.code} value={tp.code}>
                        {templateName(tp, locale)}
                      </option>
                    ))}
                  </select>
                </Field>
                <fieldset>
                  <legend className="text-sm font-medium">{t.palette}</legend>
                  <div className="mt-2 flex gap-3">
                    {template.palettes.map((p, i) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, paletteIndex: i }))}
                        aria-pressed={draft.paletteIndex === i}
                        title={p.name}
                        className={`h-12 w-12 rounded-full border-4 ${draft.paletteIndex === i ? "border-bleu" : "border-surface"} shadow`}
                        style={{ background: `linear-gradient(135deg, ${p.sky}, ${p.mid}, ${p.deep})` }}
                      >
                        <span className="sr-only">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <PhotoField
                  photos={c.gallery}
                  invitationId={mode.kind === "cloud" ? mode.id : undefined}
                  t={t}
                  onChange={(photos) =>
                    update((o) => ({
                      ...o,
                      gallery: photos,
                      // A photo with no other place on the page: the gallery section comes on by itself.
                      sections: showsNewPhotos(o.gallery, photoSpot, photos, photoSpot)
                        ? { ...o.sections, gallery: true }
                        : o.sections,
                    }))
                  }
                />
                {template.layout !== "signature" && (
                  <OpeningPicker
                    value={resolveOpening(template, c.opening)}
                    recommended={defaultOpening(template)}
                    t={t.opening}
                    onChange={(key) => {
                      // Picking the template's own opening stores nothing, so it follows the template.
                      update((o) => ({ ...o, opening: key === defaultOpening(template) ? undefined : key }));
                      setOpeningRun((n) => n + 1);
                    }}
                    onPlay={() => {
                      setOpeningRun((n) => n + 1);
                      setShowPreview(true);
                    }}
                  />
                )}
              </>
            )}

            {step === "options" && (
              <>
                <Field label={c.eventType === "conference" ? t.hostWhatsappConference : t.hostWhatsapp}>
                  <input
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    placeholder="+216 20 000 000"
                    className={inputCls}
                    value={c.hostWhatsapp ?? ""}
                    onChange={(e) => update((o) => ({ ...o, hostWhatsapp: e.target.value || undefined }))}
                  />
                </Field>
                <SongFields content={c} t={t} update={update} />
                <fieldset>
                  <legend className="text-sm font-medium">{t.sections}</legend>
                  <p className="mt-1 text-xs text-nuit/60">{t.sectionsHint}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {SECTION_KEYS.filter((key) => c.eventType !== "conference" || !WEDDING_ONLY_SECTIONS.has(key)).map((key) => (
                      <div key={key} className="text-sm">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={sectionOn(key)}
                            onChange={(e) => {
                              const on = e.target.checked;
                              update((o) => ({
                                ...o,
                                sections: { ...o.sections, [key]: on },
                                // these two need words: start with a sentence, so the section shows at once
                                ...(on && key === "dressCode" && !hasText(o.dressCode) ? { dressCode: words(DRESS_PRESETS[0]) } : {}),
                                ...(on && key === "gifts" && !hasText(o.gifts) ? { gifts: words(GIFT_PRESETS[0]) } : {}),
                              }));
                            }}
                          />
                          {t.sectionNames[key]}
                        </label>
                        {sectionOn(key) && sectionHint(key) && (
                          <p className="ms-6 mt-0.5 text-xs text-amber-800">{sectionHint(key)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </fieldset>
                {(["dressCode", "gifts"] as const)
                  .filter((key) => c.sections[key] && !(key === "gifts" && c.eventType === "conference"))
                  .map((key) => (
                    <div key={key} className="space-y-3">
                      <BiText
                        label={t.sectionTexts[key]}
                        value={c[key] ?? {}}
                        langs={langs}
                        t={t}
                        multiline
                        onChange={(v) => update((o) => ({ ...o, [key]: hasText(v) ? v : undefined }))}
                      />
                      <Presets
                        label={t.presets.title}
                        names={t.presets[key]}
                        presets={key === "gifts" ? GIFT_PRESETS : DRESS_PRESETS}
                        onPick={(p) => update((o) => ({ ...o, [key]: words(p) }))}
                      />
                    </div>
                  ))}
                <PaidOptions
                  locale={locale}
                  t={t.paid}
                  tPricing={tPricing}
                  host={host}
                  link={link}
                  suggestion={names}
                  onLink={chooseLink}
                  video={wantsVideo}
                  onVideo={chooseVideo}
                  owned={publishState?.addons ?? []}
                  ownLink={publishState?.slug}
                  live={Boolean(live)}
                  checkoutHref={mode.kind === "cloud" ? `/${locale}/compte/invitations/${mode.id}/paiement` : undefined}
                />
              </>
            )}
          </div>

          {/* below lg the same two steps sit beside the floating preview button */}
          <div className="mt-4 hidden justify-between lg:flex">
            <StepButton back label={t.previous} onClick={() => goTo(stepNo - 1)} off={stepNo === 0} />
            <StepButton label={t.next} onClick={() => goTo(stepNo + 1)} off={stepNo === STEPS.length - 1} />
          </div>

          <div className="mt-4 rounded-2xl bg-ecume p-4 text-sm" role="status">
            {issues.length ? (
              <>
                <span className="font-medium">{t.missing}</span> {issues.map((k) => t.issues[k]).join(", ")}
              </>
            ) : (
              t.complete
            )}
          </div>
        </div>

        <aside
          className={`lg:sticky lg:top-24 lg:self-start ${showPreview ? "" : "hidden lg:block"}`}
          aria-label={t.preview}
        >
          <div className="mb-3 flex items-center justify-center gap-3">
            <p className="text-sm font-medium text-nuit/70">{t.preview}</p>
            {langs.length > 1 && (
              <div role="group" aria-label={t.previewLanguage} className="flex rounded-full bg-surface p-0.5 ring-1 ring-nuit/10">
                {langs.map((l) => (
                  <button
                    key={l}
                    type="button"
                    lang={l}
                    aria-pressed={previewLocale === l}
                    onClick={() => setPreviewLang(l)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${previewLocale === l ? "bg-nuit text-on-accent" : "text-nuit"}`}
                  >
                    {l === "ar" ? "عربي" : "FR"}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setFullRun((n) => n + 1)}
              className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-nuit shadow-sm ring-1 ring-nuit/10 hover:text-bleu"
            >
              {t.playOpening}
            </button>
          </div>
          <p className="mx-auto mb-3 max-w-[360px] text-center text-xs text-nuit/70">
            <bdi dir="ltr" data-address className="block truncate text-sm font-medium text-nuit">
              {host}/{address}
            </bdi>
            {ownsLink || wantsLink ? tPricing.addons.custom_link.name : t.paid.freeLink}
          </p>
          {(wide || showPreview) && preview}
        </aside>
      </div>

      {fullRun > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.preview}
          className="guest-tokens fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-surface"
        >
          <InvitationView
            key={fullRun}
            preview
            fullScreen
            showOpening
            invitation={draftInvitation}
            template={template}
            locale={previewLocale}
            t={tInvitation}
          />
          {/* Two round buttons in the corner, clear of the opening's title and tap hint. */}
          <div className="pointer-events-none fixed end-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setFullRun(0)}
              aria-label={t.hidePreview}
              title={t.hidePreview}
              className="pointer-events-auto grid size-11 place-items-center rounded-full bg-nuit text-on-accent shadow-lg ring-2 ring-surface/85"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setFullRun((n) => n + 1)}
              aria-label={t.replayOpening}
              title={t.replayOpening}
              className="pointer-events-auto grid size-11 place-items-center rounded-full bg-surface/90 text-nuit shadow-lg ring-1 ring-nuit/10 backdrop-blur"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v5h5" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* pe-21 on phones: room for the round WhatsApp button in the corner */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex items-center justify-center gap-3 px-4 *:pointer-events-auto max-sm:justify-between max-sm:gap-2 max-sm:pe-21 lg:hidden">
        {!showPreview && <StepButton back floating label={t.previous} onClick={() => goTo(stepNo - 1)} off={stepNo === 0} />}
        <button
          type="button"
          onClick={() => {
            // on a phone the preview opens full screen on the closed opening, as a guest sees it
            if (showPreview) setShowPreview(false);
            else setFullRun((n) => n + 1);
          }}
          className="btn btn-primary shadow-lg max-sm:!px-4"
        >
          {showPreview ? t.hidePreview : t.showPreview}
        </button>
        {!showPreview && (
          <StepButton floating label={t.next} onClick={() => goTo(stepNo + 1)} off={stepNo === STEPS.length - 1} />
        )}
      </div>
    </div>
  );
}

/** Previous or next step: the word and its arrow, or the arrow alone on phones, where the button floats. */
function StepButton({
  label,
  onClick,
  off,
  back = false,
  floating = false,
}: {
  label: string;
  onClick: () => void;
  /** No step on this side: the button keeps its place, unseen. */
  off: boolean;
  back?: boolean;
  floating?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`btn btn-quiet ${off ? "invisible" : ""} ${floating ? "!bg-surface shadow-lg max-sm:!size-12 max-sm:!p-0" : ""} ${back ? "" : "flex-row-reverse"}`}
    >
      <svg
        aria-hidden
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0 rtl:-scale-x-100"
      >
        <path d={back ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6"} />
      </svg>
      <span className={floating ? "max-sm:sr-only" : ""}>{label}</span>
    </button>
  );
}

const inputCls = "field";

const hasText = (v: I18n | undefined) => Boolean(v?.fr?.trim() || v?.ar?.trim());
const words = (p: Preset): I18n => ({ fr: p.fr, ar: p.ar });

/** True when a change (photos added, or another template) gives the gallery section its first or more photos. */
const showsNewPhotos = (before: string[], spotBefore: boolean, after: string[], spotAfter: boolean) =>
  galleryPhotos(after, spotAfter).length > galleryPhotos(before, spotBefore).length;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

/** Ready-made lines (French + Tunisian Arabic) the host taps to fill a field. */
function Presets({
  label,
  names,
  presets,
  onPick,
}: {
  label: string;
  names: Record<string, string>;
  presets: Preset[];
  onPick: (p: Preset) => void;
}) {
  if (!presets.length) return null;
  return (
    <div className="-mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-nuit/60">{label}</span>
      {presets.map((p) => (
        <button
          key={p.key}
          type="button"
          className="min-h-9 rounded-full border border-bleu/40 px-3 py-1.5 text-bleu hover:bg-ecume"
          onClick={() => onPick(p)}
        >
          {names[p.key] ?? p.key}
        </button>
      ))}
    </div>
  );
}

function BiText({
  label,
  value,
  langs,
  t,
  onChange,
  multiline = false,
}: {
  label: string;
  value: I18n;
  langs: ("fr" | "ar")[];
  t: Dictionary["editor"];
  onChange: (v: I18n) => void;
  multiline?: boolean;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className={`mt-1 grid gap-2 ${langs.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {langs.map((l) => {
          const common = {
            lang: l,
            dir: l === "ar" ? ("rtl" as const) : ("ltr" as const),
            "aria-label": `${label} ${l === "fr" ? t.inFrench : t.inArabic}`,
            placeholder: l === "fr" ? t.inFrench : t.inArabic,
            className: inputCls.replace("mt-1 ", ""),
            value: value[l] ?? "",
          };
          return multiline ? (
            <textarea
              key={l}
              rows={3}
              maxLength={600}
              {...common}
              onChange={(e) => onChange({ ...value, [l]: e.target.value })}
            />
          ) : (
            <input key={l} maxLength={120} {...common} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
          );
        })}
      </div>
    </fieldset>
  );
}

const PRO_KINDS: Ceremony["kind"][] = ["conference", "gala", "custom"];

function CeremonyFields({
  ceremony,
  eventType,
  langs,
  t,
  canRemove,
  onChange,
  onRemove,
}: {
  ceremony: Ceremony;
  eventType: EventTypeKey;
  langs: ("fr" | "ar")[];
  t: Dictionary["editor"];
  canRemove: boolean;
  onChange: (c: Ceremony) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-nuit/8 bg-chaux/70 p-4">
      <div className="flex items-end justify-between gap-3">
        <Field label={t.ceremonyKind}>
          <select
            className={inputCls}
            value={ceremony.kind}
            onChange={(e) => {
              const kind = e.target.value as Ceremony["kind"];
              onChange({ ...ceremony, kind, title: newCeremony(kind).title });
            }}
          >
            {CEREMONY_KINDS.filter((k) =>
              eventType === "conference" ? PRO_KINDS.includes(k) : k !== "conference" && k !== "gala",
            ).map((k) => (
              <option key={k} value={k}>
                {t.ceremonyKinds[k]}
              </option>
            ))}
          </select>
        </Field>
        {canRemove && (
          <button type="button" onClick={onRemove} className="pb-2.5 text-sm text-nuit/60 underline">
            {t.remove}
          </button>
        )}
      </div>
      <BiText
        label={t.ceremonyTitle}
        value={ceremony.title}
        langs={langs}
        t={t}
        onChange={(v) => onChange({ ...ceremony, title: v })}
      />
      <Field label={t.when}>
        <input
          type="datetime-local"
          dir="ltr"
          className={inputCls}
          value={isoToLocalInput(ceremony.startsAt, ceremony.timezone)}
          onChange={(e) =>
            e.target.value && onChange({ ...ceremony, startsAt: localInputToIso(e.target.value, ceremony.timezone) })
          }
        />
        {isDefaultStart(ceremony.startsAt, ceremony.timezone) && (
          <span className="mt-1 block text-xs font-normal text-amber-800">{t.defaultDateHint}</span>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.venue}>
          <input
            className={inputCls}
            maxLength={200}
            value={ceremony.venueName}
            onChange={(e) => onChange({ ...ceremony, venueName: e.target.value })}
          />
        </Field>
        <Field label={t.address}>
          <input
            className={inputCls}
            maxLength={400}
            value={ceremony.address ?? ""}
            onChange={(e) => onChange({ ...ceremony, address: e.target.value || undefined })}
          />
        </Field>
      </div>
    </div>
  );
}

function SongFields({
  content: c,
  t,
  update,
}: {
  content: InvitationContent;
  t: Dictionary["editor"];
  update: (fn: (c: InvitationContent) => InvitationContent) => void;
}) {
  const song = c.song?.kind === "link" ? c.song : undefined;
  const embed = song && songEmbed(song.url);
  const set = (patch: Partial<{ url: string; startAt: number; rightsConfirmed: boolean }>) =>
    update((o) => {
      const cur =
        o.song?.kind === "link" ? o.song : { kind: "link" as const, url: "", startAt: 0, rightsConfirmed: false };
      const next = { ...cur, ...patch };
      if (!next.url) return { ...o, song: undefined };
      return { ...o, song: next as InvitationContent["song"] };
    });
  return (
    <div className="space-y-3">
      <Field label={t.songLink}>
        <input
          type="url"
          dir="ltr"
          placeholder="https://youtu.be/…"
          className={inputCls}
          value={song?.url ?? ""}
          onChange={(e) => set({ url: e.target.value.trim() })}
        />
      </Field>
      <p className={`-mt-2 text-xs ${song && !embed ? "text-red-700" : "text-nuit/60"}`} role="status">
        {song && !embed ? t.songInvalid : t.songHint}
      </p>
      {song && (
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(song.rightsConfirmed)}
              onChange={(e) => set({ rightsConfirmed: e.target.checked })}
            />
            {t.songRights}
          </label>
          {embed?.kind !== "soundcloud" && (
            <label className="flex items-center gap-2 text-sm">
              {t.songStart}
              <input
                type="number"
                min={0}
                inputMode="numeric"
                className="w-20 rounded-lg border border-nuit/15 px-2 py-1"
                value={song.startAt ?? 0}
                onChange={(e) => set({ startAt: Math.max(0, Number(e.target.value) || 0) })}
              />
            </label>
          )}
        </div>
      )}
    </div>
  );
}

function SaveBadge({ state, t }: { state: SaveState; t: Dictionary["editor"] }) {
  const label = {
    idle: "",
    saving: t.saving,
    savedLocal: t.savedLocal,
    savedCloud: t.savedCloud,
    error: t.saveError,
  }[state];
  if (!label) return null;
  return (
    <span className={state === "error" ? "text-red-700" : "text-nuit/60"} role="status">
      {label}
    </span>
  );
}

type Conference = Extract<InvitationContent, { eventType: "conference" }>;
type ConfProps = {
  content: Conference;
  langs: ("fr" | "ar")[];
  t: Dictionary["editor"];
  update: (fn: (c: InvitationContent) => InvitationContent) => void;
};
const conf = (fn: (c: Conference) => Conference) => (o: InvitationContent) =>
  o.eventType === "conference" ? fn(o) : o;

function ConferenceDetails({ content: c, langs, t, update }: ConfProps) {
  return (
    <>
      <BiText
        label={t.eventName}
        value={c.eventName}
        langs={langs}
        t={t}
        onChange={(v) => update(conf((o) => ({ ...o, eventName: v })))}
      />
      <BiText
        label={t.organizer}
        value={c.organizer ?? {}}
        langs={langs}
        t={t}
        onChange={(v) => update(conf((o) => ({ ...o, organizer: v })))}
      />
      <LogoField value={c.logoUrl} t={t} onChange={(v) => update(conf((o) => ({ ...o, logoUrl: v })))} />
      <Field label={t.registrationUrl}>
        <input
          type="url"
          dir="ltr"
          placeholder="https://"
          className={inputCls}
          value={c.registrationUrl ?? ""}
          onChange={(e) => update(conf((o) => ({ ...o, registrationUrl: e.target.value.trim() || undefined })))}
        />
      </Field>
    </>
  );
}

/** Logo: re-encoded on the device (max 360 px, WebP) so the draft stays small and no upload service is needed. */
function LogoField({
  value,
  t,
  onChange,
}: {
  value?: string;
  t: Dictionary["editor"];
  onChange: (v: string | undefined) => void;
}) {
  const [error, setError] = useState(false);
  async function pick(file: File | undefined) {
    setError(false);
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8_000_000) return setError(true);
    try {
      const bitmap = await createImageBitmap(file);
      const k = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * k));
      canvas.height = Math.max(1, Math.round(bitmap.height * k));
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let url = canvas.toDataURL("image/webp", 0.85);
      if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/png");
      if (!logoSchema.safeParse(url).success) return setError(true);
      onChange(url);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="text-sm">
      <p className="font-medium">{t.logo}</p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element -- data URL preview
          <img
            src={value}
            alt=""
            className="h-16 w-auto max-w-40 rounded-lg border border-nuit/10 bg-surface object-contain p-1"
          />
        )}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={t.logo}
          className="text-sm file:me-3 file:rounded-full file:border-0 file:bg-ecume file:px-4 file:py-2 file:text-nuit"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        {value && (
          <button type="button" onClick={() => onChange(undefined)} className="text-nuit/60 underline">
            {t.logoRemove}
          </button>
        )}
      </div>
      <p className={`mt-1 ${error ? "text-red-700" : "text-nuit/60"}`} role={error ? "alert" : undefined}>
        {error ? t.logoError : t.logoHint}
      </p>
    </div>
  );
}

function AgendaFields({ content: c, langs, t, update }: ConfProps) {
  const set = (i: number, patch: Partial<Conference["agenda"][number]>) =>
    update(conf((o) => ({ ...o, agenda: o.agenda.map((a, j) => (j === i ? { ...a, ...patch } : a)) })));
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold">{t.agenda}</legend>
      {c.agenda.map((a, i) => (
        <div key={a.id} className="space-y-3 rounded-2xl border border-nuit/8 bg-chaux/70 p-4">
          <div className="flex items-end justify-between gap-3">
            <Field label={t.agendaTime}>
              <input
                type="time"
                dir="ltr"
                className={`${inputCls} w-36`}
                value={a.time}
                onChange={(e) => set(i, { time: e.target.value })}
              />
            </Field>
            <button
              type="button"
              onClick={() => update(conf((o) => ({ ...o, agenda: o.agenda.filter((_, j) => j !== i) })))}
              className="pb-2.5 text-sm text-nuit/60 underline"
            >
              {t.remove}
            </button>
          </div>
          <BiText label={t.agendaTitle} value={a.title} langs={langs} t={t} onChange={(v) => set(i, { title: v })} />
          <Field label={t.agendaSpeaker}>
            <input
              className={inputCls}
              maxLength={120}
              value={a.speaker ?? ""}
              onChange={(e) => set(i, { speaker: e.target.value || undefined })}
            />
          </Field>
        </div>
      ))}
      {c.agenda.length < 30 && (
        <button
          type="button"
          className="min-h-11 rounded-full border border-dashed border-bleu px-4 py-2 text-sm font-medium text-bleu hover:bg-ecume"
          onClick={() =>
            update(
              conf((o) => ({
                ...o,
                agenda: [...o.agenda, { id: newId(), time: nextTime(o.agenda), title: {} }],
              })),
            )
          }
        >
          + {t.addAgenda}
        </button>
      )}
    </fieldset>
  );
}

/** Next agenda slot: one hour after the last one, 09:00 to start. */
function nextTime(agenda: { time: string }[]): string {
  const last = agenda.at(-1)?.time;
  if (!last) return "09:00";
  const h = Math.min(23, Number(last.slice(0, 2)) + 1);
  return `${String(h).padStart(2, "0")}:${last.slice(3, 5)}`;
}

function SpeakerFields({ content: c, langs, t, update }: ConfProps) {
  const set = (i: number, patch: Partial<Conference["speakers"][number]>) =>
    update(conf((o) => ({ ...o, speakers: o.speakers.map((a, j) => (j === i ? { ...a, ...patch } : a)) })));
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold">{t.speakers}</legend>
      {c.speakers.map((sp, i) => (
        <div key={sp.id} className="space-y-3 rounded-2xl border border-nuit/8 bg-chaux/70 p-4">
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <Field label={t.speakerName}>
                <input
                  className={inputCls}
                  maxLength={120}
                  value={sp.name}
                  onChange={(e) => set(i, { name: e.target.value })}
                />
              </Field>
            </div>
            <button
              type="button"
              onClick={() => update(conf((o) => ({ ...o, speakers: o.speakers.filter((_, j) => j !== i) })))}
              className="pb-2.5 text-sm text-nuit/60 underline"
            >
              {t.remove}
            </button>
          </div>
          <BiText
            label={t.speakerRole}
            value={sp.role ?? {}}
            langs={langs}
            t={t}
            onChange={(v) => set(i, { role: v })}
          />
        </div>
      ))}
      {c.speakers.length < 20 && (
        <button
          type="button"
          className="min-h-11 rounded-full border border-dashed border-bleu px-4 py-2 text-sm font-medium text-bleu hover:bg-ecume"
          onClick={() => update(conf((o) => ({ ...o, speakers: [...o.speakers, { id: newId(), name: "" }] })))}
        >
          + {t.addSpeaker}
        </button>
      )}
    </fieldset>
  );
}
