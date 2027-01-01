"use client";

import type { SongEmbed } from "@/lib/song";
import type { SignatureStyle } from "@/lib/templates";
import { useScrollLock } from "@/lib/useScrollLock";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePageLoaded } from "../usePageLoaded";
import { REPLAY_EVENT } from "./ReplayOpening";
import { RitualStage } from "./RitualGates";
import { VelvetScene } from "./VelvetScene";
import { FrameScene } from "./FrameScene";
import { VellumScene } from "./VellumScene";
import { Bottle, Candles, PortalBalloons } from "./ObjectGates";
import { Brocade } from "./BrocadeGate";
import { Painted } from "./PaintedGate";
import { Sealed } from "./SealedGate";
import { Stitched, type StitchedWords } from "./StitchedGate";
import { Pen, type PenWords } from "./PenGate";
import { Ambient } from "./Ambient";
import { SongProvider, SongToggle, type SongLabels } from "./SongPlayer";
import s from "./signature.module.css";

interface Props {
  /**
   * gatefold: two panels tied by a ribbon. envelope: a pointed flap sealed with wax, the envelope slides away.
   * curtain: satin drapes part to the sides. veil: a lace-edged tulle veil lifts away. bloom: the cover opens
   * in a widening circle from the seal, its flowers drifting outward.
   */
  kind?: NonNullable<SignatureStyle["gate"]>;
  /** Botanical cut-outs printed on each panel of the card (server-rendered). */
  left: ReactNode;
  right: ReactNode;
  /** Text above the seal (kicker, names, date). */
  top: ReactNode;
  monogram: string;
  /** Folder of the rendered palace entrance (hall, door leaves, frame). */
  palace?: string;
  /** Door without the satin ribbon and bow (Palais Dec 9, Jasmin Dec 18): the whole door is the tap target. */
  bareDoor?: boolean;
  /** Folder of a themed door (facade, two leaves, the view behind). */
  portal?: string;
  /** Light floods through the opened door, then the place clears slowly (see SignatureStyle.portalLight). */
  portalLight?: boolean;
  /** Something alive in front of the portal door (SignatureStyle.portalExtra). */
  portalExtra?: SignatureStyle["portalExtra"];
  /** Candles gate: the flames, percent of the stage (SignatureStyle.flames). */
  flames?: [number, number][];
  /** A Blender-modelled door for the gate "door" (see SignatureStyle.doorArt). */
  doorArt?: string;
  /** The doorway of a photographed door, [left, top, width, height] in percent (SignatureStyle.doorBox). */
  doorBox?: [number, number, number, number];
  /** Photographed object of the velvet gate (SignatureStyle.real.object) and what its card shows. */
  objectArt?: string;
  objectCard?: ReactNode;
  /** Frame gate: brass plaque under the frame, and the photo shown in it before the opening. */
  objectPlaque?: ReactNode;
  objectPhoto?: string;
  /** Vellum gate: printable area of the card (SignatureStyle.real.area). */
  objectArea?: [number, number, number, number];
  /** Brocade gate: folder of the envelope stills and the scene, and what the scene's sky says (names, date). */
  brocade?: string;
  brocadeCard?: ReactNode;
  /** Painted gate (Rivage peint): folder of the painted envelope and frame, inside colour, names on the panel. */
  painted?: string;
  paintedInside?: string;
  /** Sealed gate (Sceau de minuit): folder of the envelope layers and the framed card. */
  sealed?: string;
  /** Stitched gate (Point de coeur): the words of the embroidered card. */
  stitched?: StitchedWords;
  /** Pen gate (À la plume): the words the pen writes. */
  pen?: PenWords;
  sealSrc: string;
  sealLabel: string;
  hint: string;
  skipLabel: string;
  languages?: { code: string; label: string; href: string; current: boolean }[];
  languageLabel: string;
  songUrl?: string;
  songStart: number;
  /** The host's song by link (YouTube, SoundCloud): a button once the card is open, never a hidden player. */
  song?: SongEmbed | null;
  songLabels?: SongLabels;
  /** Petal colours for the burst when the card opens (none: no petals). */
  petals?: string[];
  /** Editor preview without the card. */
  bypass?: boolean;
  /** Fill the parent (editor phone frame) instead of the screen. */
  contained?: boolean;
  children: ReactNode;
}

type State = "closed" | "opening" | "open";

/**
 * Signature opening: a gatefold card tied with a satin ribbon and closed by a wax seal with the couple's
 * initials. Tapping the seal (which also starts the host's song, as browsers require a gesture) cracks it,
 * the two panels swing open and the invitation, already underneath, shows through. The envelope variant lifts
 * a pointed flap and slides the envelope down, so the invitation reads as the card pulled out of it. CSS only.
 */
/** Speed of the drawn openings: 0.65 stretches the ~5.5 s cards to the ~8.5 s of the Sidi Bou door. */
const OPENING_RATE = 0.65;

export function SignatureGate({
  kind = "gatefold",
  left,
  right,
  top,
  monogram,
  palace,
  bareDoor = false,
  portal,
  portalLight = false,
  portalExtra,
  flames,
  doorArt,
  doorBox,
  objectArt,
  objectCard,
  objectPlaque,
  objectPhoto,
  objectArea,
  brocade,
  brocadeCard,
  painted,
  paintedInside,
  sealed,
  stitched,
  pen,
  sealSrc,
  sealLabel,
  hint,
  skipLabel,
  languages,
  languageLabel,
  songUrl,
  songStart,
  song,
  songLabels,
  bypass = false,
  contained = false,
  petals,
  children,
}: Props) {
  const [state, setState] = useState<State>(bypass ? "open" : "closed");
  const loaded = usePageLoaded();
  // The film templates (L'écrin) open on a Blender film, played like the palace one.
  const film = kind === "palace" || kind === "film";
  const ritual = kind === "trace";
  const bare = bareDoor || kind === "film";
  // Dec 18 2026: openings on a photographed object (the cake, the bottle) share the portal door's frame and tap target
  const objectGate = kind === "candles" || kind === "bottle";
  const selfTimed =
    film ||
    objectGate ||
    kind === "portal" ||
    kind === "velvet" ||
    kind === "frame" ||
    kind === "vellum" ||
    kind === "brocade" ||
    kind === "painted" ||
    kind === "sealed" ||
    kind === "stitched" ||
    kind === "pen";
  const audio = useRef<HTMLAudioElement>(null);
  /** The guest turned the sound off. */
  const quietRef = useRef(false);
  const [fading, setFading] = useState(false);
  // The photo openings (velvet, frame, vellum) end on the page's first screen: nothing left to fade, open at once.
  // The films and the Sidi Bou door fade out, and the gate's animationend opens the page as soon as the fade ends;
  // the timer is only a safety net in case no animation runs.
  const finish = useCallback(() => {
    if (
      kind === "velvet" ||
      kind === "frame" ||
      kind === "vellum" ||
      kind === "brocade" ||
      kind === "painted" ||
      kind === "sealed" ||
      kind === "stitched" ||
      kind === "pen"
    ) {
      setState("open");
      return;
    }
    setFading(true);
    window.setTimeout(() => setState("open"), 1000);
  }, [kind]);

  // "Revoir l'ouverture" at the bottom of the page closes the card again.
  useEffect(() => {
    if (bypass) return;
    const replay = () => {
      audio.current?.pause();
      setFading(false);
      setState("closed");
    };
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, [bypass]);

  // The page stays still under the closed card.
  useScrollLock(!contained && state !== "open");

  useEffect(() => {
    if (state !== "opening") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // the palace film ends the opening itself; the timer is only its safety net
    const id = window.setTimeout(
      () => setState("open"),
      reduced ? 50 : selfTimed ? 15000 : Math.ceil(5600 / OPENING_RATE),
    );
    return () => window.clearTimeout(id);
  }, [state, selfTimed]);

  // Every drawn opening plays at the unhurried pace of the Sidi Bou door (Mohamed, Dec 12): all the CSS animations and
  // transitions of the card are slowed together, so their timings stay in step. Films and the Sidi Bou door keep their own.
  const gateRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The conference badge keeps its own brisker pace: guests of a pro event came for the programme (visitor test, Dec 17).
    if (state !== "opening" || selfTimed || kind === "badge") return;
    const slow = () =>
      gateRef.current?.getAnimations({ subtree: true }).forEach((a) => {
        if (a.playbackRate === 1) a.playbackRate = OPENING_RATE;
      });
    const raf = requestAnimationFrame(slow);
    const ids = [60, 250, 800, 2000].map((t) => window.setTimeout(slow, t));
    return () => {
      cancelAnimationFrame(raf);
      ids.forEach((i) => window.clearTimeout(i));
    };
  }, [state, selfTimed, kind]);

  const open = useCallback(() => {
    if (audio.current) {
      audio.current.currentTime = songStart;
      if (!quietRef.current) void audio.current.play().catch(() => {});
    }
    setState((st) => (st === "closed" ? "opening" : st));
  }, [songStart]);

  // A template without an opening: the first tap anywhere on the page starts the song file.
  useEffect(() => {
    if (!songUrl || !bypass || contained) return;
    document.addEventListener("click", open, { once: true });
    return () => document.removeEventListener("click", open);
  }, [songUrl, bypass, contained, open]);

  return (
    <>
      {songUrl && <audio ref={audio} src={songUrl} preload="none" loop />}
      {/* iPhone crashes (Dec 19 2026, "A problem repeatedly occurred"): while the full-screen card is closed the page
          under it is not painted and its animations wait, so Safari does not hold the whole invitation's layers in
          memory on top of the opening's. It shows again the moment the opening starts. */}
      {/* the brocade covers the whole screen until it ends: the page sleeps through its opening too (iPhone memory) */}
      <div
        className={s.under}
        data-asleep={
          (state === "closed" ||
            (state === "opening" &&
              (kind === "brocade" || kind === "painted" || kind === "sealed" || kind === "stitched" || kind === "pen"))) &&
          !contained &&
          !bypass
            ? ""
            : undefined
        }
        // Until the opening itself has loaded, nothing of the page under it is fetched (its pictures, papers and fonts
        // used to delay the code that answers the tap by several seconds on a phone).
        data-cold={!loaded && state === "closed" && !contained && !bypass ? "" : undefined}
      >
        {song && songLabels ? (
          <SongProvider key={song.src} song={song} labels={songLabels} gateOpen={state === "open"}>
            {children}
          </SongProvider>
        ) : (
          children
        )}
      </div>
      {songUrl && songLabels && state !== "closed" && <SongToggle audio={audio} quietRef={quietRef} labels={songLabels} />}
      {petals && petals.length > 0 && state !== "closed" && !contained && !bypass && <Petals colors={petals} />}
      {state !== "open" && (
        <div
          ref={gateRef}
          className={s.gate}
          data-kind={film ? "palace" : objectGate ? "portal" : kind}
          data-film={kind}
          data-state={state}
          data-fading={fading ? "" : undefined}
          data-light={kind === "portal" && portalLight ? "" : undefined}
          data-art={(kind === "door" || kind === "slide") && doorArt ? "" : undefined}
          data-contained={contained ? "" : undefined}
          // The page unlocks as soon as the card's own fade-out ends, instead of waiting for the safety timer
          // (which left the page frozen for up to 4 s after the drawn openings, visitor test Dec 17).
          onAnimationEnd={(e) => {
            // the gate itself only ever runs gateOut (module CSS may rename it, so the name is not checked)
            if (e.target === e.currentTarget) setState("open");
          }}
          style={
            doorBox
              ? ({
                  "--door-x": `${doorBox[0]}%`,
                  "--door-y": `${doorBox[1]}%`,
                  "--door-w": `${doorBox[2]}%`,
                  "--door-h": `${doorBox[3]}%`,
                } as CSSProperties)
              : undefined
          }
        >
          <div className={s.gateInner}>
            {ritual ? (
              <>
                <RitualStage kind="trace" state={state} onOpen={open} label={sealLabel} art={doorArt} />
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
              </>
            ) : kind === "vellum" && objectArt && objectArea ? (
              <Vellum
                folder={objectArt}
                playing={state === "opening"}
                onEnd={finish}
                onTap={open}
                card={objectCard}
                area={objectArea}
              />
            ) : kind === "frame" && objectArt ? (
              <Frame
                folder={objectArt}
                playing={state === "opening"}
                onEnd={finish}
                onTap={open}
                card={objectCard}
                plaque={objectPlaque}
                photo={objectPhoto}
              />
            ) : kind === "velvet" && objectArt ? (
              <Velvet folder={objectArt} playing={state === "opening"} onEnd={finish} onTap={open} card={objectCard} />
            ) : kind === "brocade" && brocade ? (
              <Brocade
                folder={brocade}
                playing={state === "opening"}
                onEnd={finish}
                sealSrc={sealSrc}
                monogram={monogram}
                card={brocadeCard}
              />
            ) : kind === "painted" && painted ? (
              <Painted
                folder={painted}
                playing={state === "opening"}
                onEnd={finish}
                inside={paintedInside}
                card={brocadeCard}
              />
            ) : kind === "sealed" && sealed ? (
              <Sealed folder={sealed} playing={state === "opening"} onEnd={finish} card={brocadeCard} />
            ) : kind === "stitched" && stitched ? (
              <Stitched words={stitched} playing={state === "opening"} onEnd={finish} />
            ) : kind === "pen" && pen ? (
              <Pen words={pen} playing={state === "opening"} onEnd={finish} />
            ) : kind === "candles" && portal ? (
              <Candles folder={portal} flames={flames ?? []} playing={state === "opening"} onEnd={finish} />
            ) : kind === "bottle" && portal ? (
              <Bottle folder={portal} playing={state === "opening"} onEnd={finish} card={top} />
            ) : kind === "portal" && portal ? (
              <Portal
                folder={portal}
                light={portalLight}
                extra={portalExtra}
                playing={state === "opening"}
                onEnd={finish}
              />
            ) : film && palace ? (
              <PalaceFilm folder={palace} playing={state === "opening"} onEnd={finish} top={top} bare={bare} />
            ) : kind === "badge" ? (
              <div className={s.badgeBg} aria-hidden>
                <span className={s.badgeGrid} />
                <span className={s.badgeGlow} />
              </div>
            ) : kind === "slide" ? (
              <>
                {(["L", "R"] as const).map((side) => (
                  <div key={side} className={`${s.slab} ${side === "L" ? s.slabL : s.slabR}`}>
                    {doorArt ? (
                      // eslint-disable-next-line @next/next/no-img-element -- pre-rendered slab, above the fold
                      <img
                        className={s.slabImg}
                        src={`${doorArt}/door-${side === "L" ? "l" : "r"}.webp`}
                        alt=""
                        fetchPriority="high"
                      />
                    ) : (
                      <svg className={s.slabArt} viewBox="0 0 200 844" preserveAspectRatio="xMidYMid slice" aria-hidden>
                        <DecoPanel />
                      </svg>
                    )}
                    {side === "L" ? left : right}
                  </div>
                ))}
              </>
            ) : kind === "door" && doorArt ? (
              <>
                {/* eslint-disable @next/next/no-img-element -- pre-rendered stills of the door, above the fold */}
                <div className={`${s.portalStage} ${s.doorArtStage}`} aria-hidden>
                  <span className={s.doorGlow} />
                  <img className={s.portalFacade} src={`${doorArt}/facade.webp`} alt="" fetchPriority="high" />
                  {(["L", "R"] as const).map((side) => (
                    <div key={side} className={`${s.doorArtLeaf} ${side === "L" ? s.doorArtL : s.doorArtR}`}>
                      <img
                        className={s.portalLeaf}
                        src={`${doorArt}/door-${side === "L" ? "l" : "r"}.webp`}
                        alt=""
                        fetchPriority="high"
                      />
                      {!bare && <span className={s.ribbon} />}
                    </div>
                  ))}
                </div>
                {/* eslint-enable @next/next/no-img-element */}
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
              </>
            ) : kind === "door" ? (
              <>
                <div className={s.arch}>
                  {(["L", "R"] as const).map((side) => (
                    <div key={side} className={`${s.door} ${side === "L" ? s.doorL : s.doorR}`}>
                      <span className={s.panelTop} />
                      <span className={s.panelBottom} />
                      <span className={s.knob} />
                      <span className={s.ribbon} />
                    </div>
                  ))}
                </div>
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
              </>
            ) : kind === "curtain" ? (
              <>
                {(["L", "R"] as const).map((side) => (
                  <div key={side} className={`${s.drape} ${side === "L" ? s.drapeL : s.drapeR}`}>
                    <span className={s.drapeTie} />
                  </div>
                ))}
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
                <span className={s.valance} />
              </>
            ) : kind === "veil" ? (
              <div className={s.veil}>
                <span className={s.veilLace} />
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
              </div>
            ) : kind === "bloom" ? (
              <div className={s.bloom}>
                <span className={s.bloomRing} />
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
              </div>
            ) : kind === "envelope" ? (
              <div className={s.env}>
                <span className={s.envBottom} />
                <div className={s.envHalfL}>{left}</div>
                <div className={s.envHalfR}>{right}</div>
                <span className={s.envShadow} />
                <div className={s.envFlap}>
                  <span className={s.envFlapFront}>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                      <polyline points="3,0 50,94 97,0" />
                    </svg>
                  </span>
                  <span className={s.envFlapBack} />
                </div>
              </div>
            ) : (
              <>
                <div className={`${s.flap} ${s.flapL}`}>
                  <span className={s.frame} />
                  {left}
                  <span className={s.ribbon} />
                </div>
                <div className={`${s.flap} ${s.flapR}`}>
                  <span className={s.frame} />
                  {right}
                  <span className={s.ribbon} />
                </div>
              </>
            )}
            {kind === "badge" ? (
              <button
                type="button"
                className={s.badgeWrap}
                onClick={open}
                aria-label={sealLabel}
                disabled={state !== "closed"}
              >
                <span className={s.lanyard} aria-hidden />
                <span className={s.badge}>
                  <span className={s.badgeClip} aria-hidden />
                  <span className={s.badgeHead}>
                    <span className={s.badgeMono}>{monogram}</span>
                  </span>
                  <span className={s.badgeBody}>{top}</span>
                  <span className={s.badgeCode} aria-hidden />
                </span>
              </button>
            ) : film ? null : kind === "portal" ||
              objectGate ||
              kind === "brocade" ||
              kind === "painted" ||
              kind === "sealed" ||
              kind === "stitched" ||
              kind === "pen" ? (
              <div className={`${s.gateTop} ${s.portalTop}`}>{top}</div>
            ) : (
              <div className={s.gateTop}>{top}</div>
            )}
            {kind !== "badge" && !ritual && (
              <button
                type="button"
                className={s.seal}
                data-bare={(film || kind === "door") && bare ? "" : undefined}
                onClick={open}
                aria-label={sealLabel}
                disabled={state !== "closed"}
              >
                {kind === "portal" ||
                objectGate ||
                kind === "slide" ||
                kind === "velvet" ||
                kind === "frame" ||
                kind === "vellum" ||
                kind === "brocade" ||
                kind === "painted" ||
                kind === "sealed" ||
                kind === "stitched" ||
                kind === "pen" ||
                ((film || kind === "door") && bare) ? null : kind === "door" || film ? (
                  <Bow />
                ) : (
                  (["a", "b"] as const).map((h) => (
                    <span key={h} className={s.half} data-half={h}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- wax seal render, tiny and above the fold */}
                      <img src={sealSrc} alt="" fetchPriority="high" />
                      <span className={s.mono} aria-hidden>
                        {monogram}
                      </span>
                    </span>
                  ))
                )}
              </button>
            )}
            <p className={s.gateHint}>{hint}</p>
            {languages && languages.length > 1 && state === "closed" && (
              <nav className={s.langs} aria-label={languageLabel}>
                {languages.map((l) => (
                  <a
                    key={l.code}
                    href={l.href}
                    hrefLang={l.code}
                    lang={l.code}
                    aria-current={l.current ? "true" : undefined}
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
            )}
            {state === "opening" && (
              <button type="button" className={s.skip} onClick={() => setState("open")}>
                {skipLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Velvet envelope opening (see VelvetScene): the seal cracks, the envelope opens, the card rises with the names.
 * About eight seconds of CSS on photographed layers; the whole photo is the tap target.
 */
function Velvet({
  folder,
  playing,
  onEnd,
  onTap,
  card,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  onTap: () => void;
  card: ReactNode;
}) {
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(onEnd, 8200);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  const loaded = usePageLoaded();
  return (
    <div className={s.velGate} onClick={playing ? undefined : onTap}>
      <VelvetScene folder={folder} phase={playing ? "opening" : "closed"} card={card} inside={loaded || playing} />
    </div>
  );
}

/**
 * Gilt frame opening (see FrameScene): the camera walks up to the frame, the photo becomes the printed card,
 * the camera steps back and the brass plaque appears. About seven and a half seconds of CSS.
 */
function Frame({
  folder,
  playing,
  onEnd,
  onTap,
  card,
  plaque,
  photo,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  onTap: () => void;
  card: ReactNode;
  plaque?: ReactNode;
  photo?: string;
}) {
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(onEnd, 7400);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  return (
    <div className={s.velGate} onClick={playing ? undefined : onTap}>
      <FrameScene folder={folder} phase={playing ? "opening" : "closed"} card={card} plaque={plaque} photo={photo} />
    </div>
  );
}

/** Vellum opening (see VellumScene): the vellum slides off the card. About seven and a half seconds. */
function Vellum({
  folder,
  playing,
  onEnd,
  onTap,
  card,
  area,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  onTap: () => void;
  card: ReactNode;
  area: [number, number, number, number];
}) {
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(onEnd, 7600);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  return (
    <div className={s.velGate} onClick={playing ? undefined : onTap}>
      <VellumScene folder={folder} phase={playing ? "opening" : "closed"} card={card} area={area} />
    </div>
  );
}

/** Satin bow tying the two doors, drawn in SVG so it follows the template's ribbon colour. */
function Bow() {
  return (
    <span className={s.bow}>
      <svg viewBox="0 0 160 130" aria-hidden>
        <defs>
          <linearGradient id="bowSheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".75" />
            <stop offset=".35" stopColor="#fff" stopOpacity="0" />
            <stop offset=".6" stopColor="#000" stopOpacity=".08" />
            <stop offset=".8" stopColor="#fff" stopOpacity=".45" />
            <stop offset="1" stopColor="#000" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <g className={s.bowTails}>
          <path d="M74 62 C66 84 56 104 44 126 L60 122 L66 130 C72 108 78 86 80 66 Z" />
          <path d="M86 62 C94 84 104 104 116 126 L100 122 L94 130 C88 108 82 86 80 66 Z" />
        </g>
        <g className={s.bowLoops}>
          <path d="M76 56 C58 30 22 18 10 34 C0 48 12 72 40 70 C56 69 68 64 76 60 Z" />
          <path d="M84 56 C102 30 138 18 150 34 C160 48 148 72 120 70 C104 69 92 64 84 60 Z" />
          <path d="M70 56 C52 40 30 34 22 42" className={s.bowFold} />
          <path d="M90 56 C108 40 130 34 138 42" className={s.bowFold} />
        </g>
        <rect className={s.bowKnot} x="69" y="48" width="22" height="20" rx="7" />
        <g fill="url(#bowSheen)">
          <path d="M76 56 C58 30 22 18 10 34 C0 48 12 72 40 70 C56 69 68 64 76 60 Z" />
          <path d="M84 56 C102 30 138 18 150 34 C160 48 148 72 120 70 C104 69 92 64 84 60 Z" />
          <rect x="69" y="48" width="22" height="20" rx="7" />
        </g>
      </svg>
    </span>
  );
}

/** Art-deco panel of the gala sliding doors: a sunburst and stepped gold lines, drawn once per panel. */
function DecoPanel() {
  // Centred on the seal (56% of a 844 px screen): rays stop short of it, two arcs frame it.
  const cy = 473;
  const rays = Array.from({ length: 11 }, (_, i) => 105 + i * 15);
  // Rounded so the server and the browser print the same attribute values (hydration).
  const at = (a: number, r: number) =>
    [200 + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)].map(
      (v) => Math.round(v * 10) / 10,
    );
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1">
      <rect x="14" y="14" width="172" height="816" />
      <rect x="22" y="22" width="156" height="800" strokeWidth=".5" />
      {rays.map((a) => {
        const [x1, y1] = at(a, 70);
        const [x2, y2] = at(a, 150);
        return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth=".7" />;
      })}
      <path d={`M200 ${cy - 165} A165 165 0 0 0 200 ${cy + 165}`} />
      <path d={`M200 ${cy - 178} A178 178 0 0 0 200 ${cy + 178}`} strokeWidth=".5" />
      <path d="M22 120 H120 L140 100 H178 M22 744 H120 L140 764 H178" />
      <path d="M22 132 H114 L134 112 H178 M22 732 H114 L134 752 H178" strokeWidth=".5" />
    </g>
  );
}

/**
 * The palace opening is a short film rendered in Blender: the carved door swings open and the camera moves in
 * until the palace fills the screen. The closed door (the film's first frame) is the cover; the film itself is
 * fetched once the page has loaded, never in the first load, and plays on the tap.
 */
function PalaceFilm({
  folder,
  playing,
  onEnd,
  top,
  bare = false,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  top: ReactNode;
  bare?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);

  const [src, setSrc] = useState<string>();
  const [rolling, setRolling] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const load = () => setSrc(`${folder}/opening.mp4`);
    if (document.readyState === "complete") {
      const id = window.setTimeout(load, 300);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", load, { once: true });
    return () => window.removeEventListener("load", load);
  }, [folder]);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onEnd();
      return;
    }
    const v = video.current;
    if (!v) return;
    v.muted = true;
    // Phones (iOS Safari, Android data saver) ignore preload and never fire canplay before play(): start the film
    // right away, inside the tap, and show it once frames really flow.
    if (!v.getAttribute("src")) v.src = `${folder}/opening.mp4`;
    const on = () => setRolling(true);
    v.addEventListener("playing", on, { once: true });
    v.playbackRate = 0.8; // Mohamed: the opening felt too fast; 4 s film plays in 5 s
    const p = v.play();
    if (p) p.catch(() => setFallback(true)); // Low Power Mode or a blocked video: open with a zoom instead
    return () => v.removeEventListener("playing", on);
  }, [playing, folder, onEnd]);

  useEffect(() => {
    if (!fallback) return;
    const id = window.setTimeout(onEnd, 1900);
    return () => window.clearTimeout(id);
  }, [fallback, onEnd]);

  return (
    <div className={s.palStage} data-rolling={rolling ? "" : undefined} data-fallback={fallback ? "" : undefined}>
      {fallback && (
        // eslint-disable-next-line @next/next/no-img-element -- the hall behind the door, only when the film cannot play
        <img className={s.palHall} src={`${folder}/hall.webp`} alt="" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- the closed door, first frame of the film */}
      <img className={s.palCover} src={`${folder}/cover.webp`} alt="" fetchPriority="high" />
      <video
        ref={video}
        className={s.palFilm}
        src={src}
        poster={`${folder}/cover.webp`}
        muted
        playsInline
        preload="auto"
        onEnded={onEnd}
        aria-hidden
      />
      {!bare && <span className={s.palRibbon} />}
      <div className={s.palPlaque}>{top}</div>
    </div>
  );
}

/**
 * Themed door (Sidi Bou Saïd, Djerba, Tozeur, the medina): a real place seen through a door modelled in Blender.
 * On the tap the leaves swing in slowly, the camera moves through the doorway and the view settles; about five
 * seconds, all CSS on four still images (no video, nothing heavy before the tap).
 */
function Portal({
  folder,
  light,
  extra,
  playing,
  onEnd,
}: {
  folder: string;
  light: boolean;
  extra?: SignatureStyle["portalExtra"];
  playing: boolean;
  onEnd: () => void;
}) {
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : light ? 8000 : 5500);
    return () => window.clearTimeout(id);
  }, [playing, onEnd, light]);
  const loaded = usePageLoaded();
  /* eslint-disable @next/next/no-img-element -- pre-rendered stills of the door, above the fold */
  return (
    <div className={s.portalStage} aria-hidden>
      {(loaded || playing) && <img className={s.portalView} src={`${folder}/view.webp`} alt="" />}
      <div className={s.portalMove}>
        <img className={s.portalFacade} src={`${folder}/facade.webp`} alt="" fetchPriority="high" />
        <img className={`${s.portalLeaf} ${s.portalLeafL}`} src={`${folder}/door-l.webp`} alt="" fetchPriority="high" />
        <img className={`${s.portalLeaf} ${s.portalLeafR}`} src={`${folder}/door-r.webp`} alt="" fetchPriority="high" />
        {light && <img className={s.portalFacade} src={`${folder}/front.webp`} alt="" fetchPriority="high" />}
        {extra === "balloons" && <PortalBalloons folder={folder} playing={playing} />}
      </div>
      {(extra === "petals" || extra === "fireflies") && <Ambient kind={extra} contained />}
      {light && <div className={s.portalLight} />}
      <div className={s.portalVeil} />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * A burst of petals when the card opens, drifting down over the invitation and gone after a few seconds.
 * Drawn in CSS (no images); rendered only after the tap, so it costs nothing on the first load.
 */
function Petals({ colors }: { colors: string[] }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setDone(true), 7000);
    return () => window.clearTimeout(id);
  }, []);
  const [items] = useState(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: 34 }, (_, i) => ({
      x: rnd() * 100,
      dx: (rnd() - 0.5) * 160,
      size: 9 + rnd() * 12,
      delay: 0.25 + rnd() * 1.4,
      dur: 3.6 + rnd() * 2.4,
      spin: (rnd() - 0.5) * 900,
      color: colors[i % colors.length],
    }));
  });
  if (done) return null;
  return (
    <div className={s.petals} aria-hidden>
      {items.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.x}%`,
              width: p.size,
              height: p.size * 0.72,
              background: p.color,
              color: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--dx": `${p.dx}px`,
              "--spin": `${p.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
