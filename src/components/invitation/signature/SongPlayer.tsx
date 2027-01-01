"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { SongEmbed } from "@/lib/song";
import s from "./signature.module.css";

export interface SongLabels {
  title: string;
  play: string;
  stop: string;
  mute: string;
  unmute: string;
}

const PlaySong = createContext<(() => void) | null>(null);

const Note = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M9 18.2V6.1l11-2.3v11.9a3 3 0 1 1-1.8-2.7V7.4L10.8 9v9.9A3 3 0 1 1 9 16.1z" />
  </svg>
);

/** iPhone and iPad, whatever the browser (an iPad says it is a Mac). */
const isIOS = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/**
 * The host's song by link. A round button waits at the bottom of the first screen as soon as the opening ends
 * (Mohamed, Jan 1 2027: the only button was far down the page, so the song seemed broken), and the player stays in
 * sight while the guest reads on.
 *
 * YouTube's rules: the player is visible while it plays, at least 200 x 200 px, with nothing in front of it
 * (https://developers.google.com/youtube/terms/required-minimum-functionality). So no hidden player behind the opening.
 *
 * iPhones refuse the sound of a player that is created by the tap: it has to be there before, and be told to play
 * during the tap. Only they fetch it ahead, once the invitation is open; elsewhere nothing is fetched before the tap.
 */
export function SongProvider({
  song,
  labels,
  gateOpen,
  children,
}: {
  song: SongEmbed;
  labels: SongLabels;
  /** The opening is over and the invitation is on screen. */
  gateOpen: boolean;
  children: ReactNode;
}) {
  const [on, setOn] = useState(false);
  /** Address in the frame: undefined until the player is fetched. */
  const [src, setSrc] = useState<string>();
  const frame = useRef<HTMLIFrameElement>(null);
  const wanted = useRef(false);
  const playerOrigin = new URL(song.src).origin;

  const send = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), playerOrigin);
  const tellPlay = () =>
    send(song.kind === "youtube" ? { event: "command", func: "playVideo", args: [] } : { method: "play" });

  const address = (autoplay: boolean) => {
    const url = new URL(song.src);
    if (song.kind === "youtube") {
      url.searchParams.set("autoplay", autoplay ? "1" : "0");
      url.searchParams.set("enablejsapi", "1");
      url.searchParams.set("origin", window.location.origin);
    } else url.searchParams.set("auto_play", String(autoplay));
    return url.href;
  };

  // replaying the opening stops the song
  const [wasOpen, setWasOpen] = useState(gateOpen);
  if (wasOpen !== gateOpen) {
    setWasOpen(gateOpen);
    if (!gateOpen) {
      setOn(false);
      setSrc(undefined);
    }
  }

  useEffect(() => {
    if (!gateOpen || src || !isIOS()) return;
    const id = window.setTimeout(() => setSrc((cur) => cur ?? address(false)), 400);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `address` only reads the song, which keys this component
  }, [gateOpen, src]);

  // A tap that came before the player was ready is honoured when it says it is.
  useEffect(() => {
    const heard = (e: MessageEvent) => {
      if (e.origin !== playerOrigin || e.source !== frame.current?.contentWindow || !wanted.current) return;
      if (!String(e.data).includes('"onReady"')) return;
      wanted.current = false;
      tellPlay();
    };
    window.addEventListener("message", heard);
    return () => window.removeEventListener("message", heard);
  });

  const play = () => {
    if (on) return;
    setOn(true);
    wanted.current = true;
    // at once, inside the tap: this is what gives an iPhone the right to play the sound
    if (src) tellPlay();
    else setSrc(address(true));
  };
  const stop = () => {
    wanted.current = false;
    setOn(false);
    setSrc(undefined);
  };

  return (
    <PlaySong.Provider value={play}>
      {children}
      {gateOpen && (
        <div className={s.songDock} data-song={song.kind} data-on={on ? "" : undefined}>
          {src && (
            <div className={s.songCard} inert={!on}>
              <div className={s.songBar}>
                <span>{labels.title}</span>
                <button type="button" onClick={stop} aria-label={labels.stop} title={labels.stop}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
              <iframe
                ref={frame}
                src={src}
                title={labels.title}
                onLoad={() => song.kind === "youtube" && send({ event: "listening" })}
                allow="autoplay; encrypted-media; fullscreen"
                // YouTube refuses to play when it cannot see which site shows the video
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
          {!on && (
            <button type="button" className={s.songPill} onClick={play}>
              <Note />
              {labels.play}
            </button>
          )}
        </div>
      )}
    </PlaySong.Provider>
  );
}

/**
 * The sound of a song file, started by the tap that opens the invitation (SignatureGate): a speaker in the corner from
 * the opening to the end of the page, so a guest who does not want the music taps it away and can bring it back
 * (Mohamed, Jan 1 2027: "we need an option to mute the sound"). It also starts a song the phone refused. The song waits
 * while the guest is in another app.
 */
export function SongToggle({
  audio,
  quietRef,
  labels,
}: {
  audio: RefObject<HTMLAudioElement | null>;
  /** The guest silenced it: replaying the opening keeps it so. */
  quietRef: RefObject<boolean>;
  labels: SongLabels;
}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    let away = false;
    const read = () => setPlaying(!a.paused);
    const seen = () => {
      if (document.hidden && !a.paused) {
        away = true;
        a.pause();
      } else if (!document.hidden && away) {
        away = false;
        void a.play().catch(() => {});
      }
    };
    read();
    a.addEventListener("play", read);
    a.addEventListener("pause", read);
    document.addEventListener("visibilitychange", seen);
    return () => {
      a.removeEventListener("play", read);
      a.removeEventListener("pause", read);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [audio]);
  const tap = () => {
    const a = audio.current;
    if (!a) return;
    quietRef.current = !a.paused;
    if (a.paused) void a.play().catch(() => {});
    else a.pause();
  };
  const label = playing ? labels.mute : labels.unmute;
  return (
    <div className={s.songDock} data-song="file" data-on={playing ? "" : undefined}>
      <button type="button" className={s.soundBtn} onClick={tap} aria-label={label} title={label}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" strokeLinejoin="round" />
          <path d={playing ? "M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" : "M16 9.5l5 5M21 9.5l-5 5"} />
        </svg>
      </button>
    </div>
  );
}

/** The same song, offered again in its own section of the page. */
export function SongButton({ label }: { label: string }) {
  const play = useContext(PlaySong);
  return (
    <button type="button" className={`${s.btn} ${s.btnSolid} ${s.songBtn}`} onClick={() => play?.()}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M8 5v14l11-7z" />
      </svg>
      {label}
    </button>
  );
}
