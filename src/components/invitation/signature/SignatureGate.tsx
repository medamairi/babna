"use client";

import type { SignatureStyle } from "@/lib/templates";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { REPLAY_EVENT } from "./ReplayOpening";
import { RitualStage } from "./RitualGates";
import { VelvetScene } from "./VelvetScene";
import { FrameScene } from "./FrameScene";
import { VellumScene } from "./VellumScene";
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
  /** Palace door without the satin ribbon and bow (Palais, Dec 9): the whole door is the tap target. */
  bareDoor?: boolean;
  /** Folder of a themed door (facade, two leaves, the view behind). */
  portal?: string;
  /** Light floods through the opened door, then the place clears slowly (see SignatureStyle.portalLight). */
  portalLight?: boolean;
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
  /** Palace film: the invitation printed on a card that moves in the film, and the card's tracked box. */
  filmCard?: SignatureStyle["filmCard"];
  sealSrc: string;
  sealLabel: string;
  hint: string;
  skipLabel: string;
  languages?: { code: string; label: string; href: string; current: boolean }[];
  languageLabel: string;
  songUrl?: string;
  songStart: number;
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
  doorArt,
  doorBox,
  objectArt,
  objectCard,
  objectPlaque,
  objectPhoto,
  objectArea,
  filmCard,
  sealSrc,
  sealLabel,
  hint,
  skipLabel,
  languages,
  languageLabel,
  songUrl,
  songStart,
  bypass = false,
  contained = false,
  petals,
  children,
}: Props) {
  const [state, setState] = useState<State>(bypass ? "open" : "closed");
  const film = kind === "palace";
  const ritual = kind === "trace";
  const bare = bareDoor;
  const audio = useRef<HTMLAudioElement>(null);
  const [fading, setFading] = useState(false);
  const finish = useCallback(() => {
    setFading(true);
    window.setTimeout(() => setState("open"), 650);
  }, []);

  // "Revoir l'ouverture" at the bottom of the page closes the card again.
  useEffect(() => {
    if (bypass) return;
    const replay = () => {
      setFading(false);
      setState("closed");
    };
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, [bypass]);

  // The page stays still under the closed card.
  useEffect(() => {
    if (contained || state === "open") return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [contained, state]);

  useEffect(() => {
    if (state !== "opening") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // the palace film ends the opening itself; the timer is only its safety net
    const id = window.setTimeout(
      () => setState("open"),
      reduced ? 50 : film || kind === "portal" || kind === "velvet" || kind === "frame" || kind === "vellum" ? 15000 : Math.ceil(5600 / OPENING_RATE),
    );
    return () => window.clearTimeout(id);
  }, [state, kind, film]);

  // Every drawn opening plays at the unhurried pace of the Sidi Bou door (Mohamed, Dec 12): all the CSS animations and
  // transitions of the card are slowed together, so their timings stay in step. Films and the Sidi Bou door keep their own.
  const gateRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state !== "opening" || film || kind === "portal" || kind === "velvet" || kind === "frame" || kind === "vellum") return;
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
  }, [state, kind, film]);

  const open = useCallback(() => {
    if (audio.current) {
      audio.current.currentTime = songStart;
      void audio.current.play().catch(() => {});
    }
    setState((st) => (st === "closed" ? "opening" : st));
  }, [songStart]);

  return (
    <>
      {songUrl && <audio ref={audio} src={songUrl} preload="none" loop />}
      {children}
      {petals && petals.length > 0 && state !== "closed" && !contained && !bypass && <Petals colors={petals} />}
      {state !== "open" && (
        <div
          ref={gateRef}
          className={s.gate}
          data-kind={film ? "palace" : kind}
          data-film={kind}
          data-state={state}
          data-fading={fading ? "" : undefined}
          data-light={kind === "portal" && portalLight ? "" : undefined}
          data-art={(kind === "door" || kind === "slide") && doorArt ? "" : undefined}
          data-contained={contained ? "" : undefined}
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
                <RitualStage
                  kind="trace"
                  state={state}
                  onOpen={open}
                  label={sealLabel}
                  art={doorArt}
                />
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
            ) : kind === "portal" && portal ? (
              <Portal folder={portal} light={portalLight} playing={state === "opening"} onEnd={finish} />
            ) : film && palace ? (
              <PalaceFilm
                folder={palace}
                playing={state === "opening"}
                onEnd={finish}
                top={top}
                bare={bare}
                card={filmCard ? objectCard : undefined}
                track={filmCard}
              />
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
                      <img className={s.slabImg} src={`${doorArt}/door-${side === "L" ? "l" : "r"}.webp`} alt="" fetchPriority="high" />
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
                      <img className={s.portalLeaf} src={`${doorArt}/door-${side === "L" ? "l" : "r"}.webp`} alt="" fetchPriority="high" />
                      <span className={s.ribbon} />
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
            ) : film ? null : kind === "portal" ? (
              <div className={`${s.gateTop} ${s.portalTop}`}>{top}</div>
            ) : (
              <div className={s.gateTop}>{top}</div>
            )}
            {kind !== "badge" && !ritual && (
              <button
                type="button"
                className={s.seal}
                data-bare={film && bare ? "" : undefined}
                onClick={open}
                aria-label={sealLabel}
                disabled={state !== "closed"}
              >
                {kind === "portal" || kind === "velvet" || kind === "frame" || kind === "vellum" || (film && bare) ? null : kind === "door" || film ? (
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
    const id = window.setTimeout(onEnd, 8300);
    return () => window.clearTimeout(id);
  }, [playing, onEnd]);
  return (
    <div className={s.velGate} onClick={playing ? undefined : onTap}>
      <VelvetScene folder={folder} phase={playing ? "opening" : "closed"} card={card} />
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
    const id = window.setTimeout(onEnd, 7600);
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
    const id = window.setTimeout(onEnd, 7800);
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
  card,
  track,
}: {
  folder: string;
  playing: boolean;
  onEnd: () => void;
  top: ReactNode;
  bare?: boolean;
  card?: ReactNode;
  track?: SignatureStyle["filmCard"];
}) {
  const video = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // The printed card follows the card in the film: its box is read from the track at the film's current frame.
  useEffect(() => {
    if (!playing || !track || !card) return;
    let raf = 0;
    const { track: rows, fadeIn } = track;
    const tick = () => {
      const v = video.current;
      const el = cardRef.current;
      if (v && el) {
        const f = v.currentTime * 30;
        let i = rows.findIndex((r) => r[0] > f);
        if (i === -1) i = rows.length - 1;
        const a = rows[Math.max(0, i - 1)];
        const b = rows[i];
        const k = b[0] === a[0] ? 1 : Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0])));
        const at = (j: number) => a[j] + (b[j] - a[j]) * k;
        el.style.left = `${at(1)}%`;
        el.style.top = `${at(2)}%`;
        el.style.width = `${at(3)}%`;
        el.style.height = `${at(4)}%`;
        // hidden below the V of the envelope's front flaps while the card is still sliding out
        if (a.length > 10) {
          const pt = (x: number, y: number) =>
            `${(((at(x) - at(1)) / at(3)) * 100).toFixed(2)}% ${(((at(y) - at(2)) / at(4)) * 100).toFixed(2)}%`;
          el.style.clipPath = `polygon(-200% -500%, 300% -500%, 300% ${(((at(10) - at(2)) / at(4)) * 100).toFixed(2)}%, ${pt(9, 10)}, ${pt(7, 8)}, ${pt(5, 6)}, -200% ${(((at(6) - at(2)) / at(4)) * 100).toFixed(2)}%)`;
        }
        el.style.opacity = String(Math.min(1, Math.max(0, (f - fadeIn[0]) / (fadeIn[1] - fadeIn[0]))));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, track, card]);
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
      {card && !fallback && (
        <div ref={cardRef} className={s.filmCard} aria-hidden>
          {card}
        </div>
      )}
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
function Portal({ folder, light, playing, onEnd }: { folder: string; light: boolean; playing: boolean; onEnd: () => void }) {
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onEnd, reduced ? 50 : light ? 8000 : 5500);
    return () => window.clearTimeout(id);
  }, [playing, onEnd, light]);
  /* eslint-disable @next/next/no-img-element -- pre-rendered stills of the door, above the fold */
  return (
    <div className={s.portalStage} aria-hidden>
      <img className={s.portalView} src={`${folder}/view.webp`} alt="" />
      <div className={s.portalMove}>
        <img className={s.portalFacade} src={`${folder}/facade.webp`} alt="" fetchPriority="high" />
        <img className={`${s.portalLeaf} ${s.portalLeafL}`} src={`${folder}/door-l.webp`} alt="" fetchPriority="high" />
        <img className={`${s.portalLeaf} ${s.portalLeafR}`} src={`${folder}/door-r.webp`} alt="" fetchPriority="high" />
        {light && <img className={s.portalFacade} src={`${folder}/front.webp`} alt="" fetchPriority="high" />}
      </div>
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
