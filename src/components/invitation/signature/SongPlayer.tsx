"use client";

import { useState } from "react";
import type { SongEmbed } from "@/lib/song";
import s from "./signature.module.css";

/** The host's song by link: nothing is fetched from YouTube or SoundCloud before the guest taps. */
export function SongPlayer({ src, kind, playLabel, title }: SongEmbed & { playLabel: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className={s.songBox} data-song={kind}>
      {on ? (
        <iframe
          src={src}
          title={title}
          height={kind === "youtube" ? 200 : 166}
          allow="autoplay; encrypted-media; fullscreen"
          // YouTube refuses to play when it cannot see which site shows the video
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className={`${s.btn} ${s.btnSolid}`} onClick={() => setOn(true)}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M8 5v14l11-7z" />
          </svg>
          {playLabel}
        </button>
      )}
    </div>
  );
}
