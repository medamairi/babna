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
  const picked = TRACKS.find(({ id }) => id === chosen);
  const [unfolded, setUnfolded] = useState(false);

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
      <div className="overflow-hidden rounded-xl border border-nuit/15">
        <div className="flex items-center">
          {picked && <Listen on={heard === picked.id} label={picked.title} t={s} onClick={() => listen(picked.id)} />}
          <button
            type="button"
            aria-expanded={unfolded}
            aria-controls="song-list"
            className="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-3 text-start font-medium"
            onClick={() => setUnfolded(!unfolded)}
          >
            <span className="min-w-0 flex-1 truncate">{picked ? <bdi>{picked.title}</bdi> : s.open}</span>
            <svg
              viewBox="0 0 24 24"
              className={`size-5 shrink-0 transition-transform ${unfolded ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
        <div id="song-list" hidden={!unfolded} className="max-h-80 overflow-y-auto border-t border-nuit/10">
          {MOODS.map((mood) => (
            <div key={mood} role="group" aria-label={s.moods[mood]}>
              <p className="sticky top-0 z-10 bg-ecume px-3 py-1.5 text-xs font-medium text-nuit/70">{s.moods[mood]}</p>
              <ul className="divide-y divide-nuit/8">
                {TRACKS.filter((track) => track.mood === mood).map(({ id, title }) => (
                  <li key={id} data-track={id} className={`flex items-center ${chosen === id ? "bg-ecume/60" : ""}`}>
                    <Listen on={heard === id} label={title} t={s} onClick={() => listen(id)} />
                    <button
                      type="button"
                      aria-pressed={chosen === id}
                      aria-label={`${chosen === id ? s.chosen : s.choose} : ${title}`}
                      className="flex min-h-12 min-w-0 flex-1 items-center gap-2 pe-3 text-start"
                      onClick={() => onChange(chosen === id ? undefined : { kind: "library", track: id })}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          <bdi>{title}</bdi>
                        </span>
                        <span className="block truncate text-xs text-nuit/60">{s.tracks[id]}</span>
                      </span>
                      <span
                        aria-hidden
                        className={`grid size-6 shrink-0 place-items-center rounded-full border text-xs ${
                          chosen === id ? "border-nuit bg-nuit text-on-accent" : "border-nuit/30"
                        }`}
                      >
                        {chosen === id && "✓"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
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

function Listen({
  on,
  label,
  t,
  onClick,
}: {
  on: boolean;
  label: string;
  t: Dictionary["editor"]["songList"];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="grid size-12 shrink-0 place-items-center"
      aria-label={`${on ? t.pause : t.listen} : ${label}`}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
        <path d={on ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
      </svg>
    </button>
  );
}
