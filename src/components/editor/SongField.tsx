"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationContent } from "@/lib/content/schemas";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { MOODS, TRACKS, trackUrl } from "@/lib/songs";
import { SongFileField } from "./SongFileField";

type Song = InvitationContent["song"];

/**
 * The music of the invitation (Mohamed, Jan 1 2027: "remove the youtube link [...] a list of songs and if they want
 * their own they need to upload a mp3"): a suggested song to hear and choose, or the host's own file. Both play from the
 * opening. One song at a time: choosing one replaces the other.
 */
export function SongField({
  song,
  invitationId,
  t,
  onChange,
}: {
  song: Song;
  invitationId?: string;
  t: Dictionary["editor"];
  onChange: (song: Song) => void;
}) {
  const s = t.songList;
  const audio = useRef<HTMLAudioElement>(null);
  /** The suggested song being heard. */
  const [heard, setHeard] = useState<string>();
  const [failed, setFailed] = useState(false);
  const chosen = song?.kind === "library" ? song.track : undefined;

  useEffect(() => {
    const a = audio.current;
    return () => a?.pause();
  }, []);

  function listen(id: string) {
    const a = audio.current;
    if (!a) return;
    if (heard === id) return a.pause();
    setFailed(false);
    a.src = trackUrl(id);
    setHeard(id);
    void a.play().catch((e: Error) => {
      // another song asked for meanwhile
      if (e.name === "AbortError") return;
      setHeard(undefined);
      setFailed(true);
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-nuit/10 p-4 text-sm" data-song-field>
      <div>
        <h3 className="font-medium">{s.title}</h3>
        <p className="mt-1 text-xs text-nuit/60">{s.hint}</p>
      </div>
      {song?.kind === "link" && (
        <p className="rounded-lg bg-ecume/60 p-3 text-xs">
          {s.oldLink}{" "}
          <button type="button" className="min-h-11 underline" onClick={() => onChange(undefined)}>
            {s.remove}
          </button>
        </p>
      )}
      <audio
        ref={audio}
        preload="none"
        onEnded={() => setHeard(undefined)}
        onPause={(e) => e.currentTarget.src.endsWith(`/${heard}`) && setHeard(undefined)}
      />
      {MOODS.map((mood) => (
        <div key={mood}>
          <h4 className="text-xs font-medium text-nuit/60">{s.moods[mood]}</h4>
          <ul className="mt-1 divide-y divide-nuit/8">
            {TRACKS.filter((track) => track.mood === mood).map(({ id, title }) => (
              <li key={id} className="flex items-center gap-3 py-2" data-track={id}>
                <button
                  type="button"
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-nuit/15"
                  aria-label={`${heard === id ? s.pause : s.listen} : ${title}`}
                  onClick={() => listen(id)}
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                    <path d={heard === id ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
                  </svg>
                </button>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    <bdi>{title}</bdi>
                  </span>
                  <span className="text-xs text-nuit/60">{s.tracks[id]}</span>
                </span>
                <button
                  type="button"
                  aria-pressed={chosen === id}
                  aria-label={`${chosen === id ? s.chosen : s.choose} : ${title}`}
                  className={`min-h-11 rounded-full border px-4 text-sm font-medium ${
                    chosen === id ? "border-nuit bg-nuit text-white" : "border-nuit/15"
                  }`}
                  onClick={() => onChange(chosen === id ? undefined : { kind: "library", track: id })}
                >
                  {chosen === id ? `✓ ${s.chosen}` : s.choose}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p role="status" className="text-xs text-red-700 empty:hidden">
        {failed && s.failed}
      </p>
      <div className="border-t border-nuit/10 pt-4">
        <SongFileField
          song={song?.kind === "upload" ? song : undefined}
          invitationId={invitationId}
          t={t}
          onChange={onChange}
        />
      </div>
    </section>
  );
}
