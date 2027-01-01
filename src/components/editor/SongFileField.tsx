"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationContent } from "@/lib/content/schemas";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cutSong, songLength } from "@/lib/invitations/cut-song";
import { dropLocalPhoto, keepLocalPhoto, uploadSong } from "@/lib/invitations/local-photos";
import { isLocalPhoto } from "@/lib/invitations/photos";
import { SONG_BUCKET, SONG_MAX_PICK_BYTES, SONG_SECONDS, songPath } from "@/lib/song";
import { fill } from "@/lib/site/url";
import { getBrowserSupabase } from "@/lib/supabase/browser";

type Upload = Extract<NonNullable<InvitationContent["song"]>, { kind: "upload" }>;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * The song as a file, the only kind that can start with the opening: the host picks it, chooses where the passage
 * starts and keeps it. It is cut and reduced on the device, then goes where the photos go (the account's storage, or
 * this browser before sign-in).
 */
export function SongFileField({
  song,
  invitationId,
  t,
  onChange,
}: {
  song?: Upload;
  /** The invitation's id once it is in the account; undefined while the draft lives in this browser. */
  invitationId?: string;
  t: Dictionary["editor"];
  onChange: (song: Upload | undefined) => void;
}) {
  const s = t.songFile;
  const [picked, setPicked] = useState<{ file: File; url: string; seconds: number }>();
  const [start, setStart] = useState(0);
  const [rights, setRights] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<"idle" | "busy" | "error" | "bad">("idle");
  const audio = useRef<HTMLAudioElement>(null);

  const url = picked?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  async function pick(file: File) {
    const made = URL.createObjectURL(file);
    try {
      const seconds = await songLength(file, made);
      setPicked({ file, url: made, seconds });
      setStart(0);
      setStatus("idle");
    } catch {
      URL.revokeObjectURL(made);
      setStatus("bad");
    }
  }

  function listen() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    a.currentTime = start;
    void a.play().catch(() => setStatus("bad"));
  }

  async function keep() {
    if (!picked) return;
    audio.current?.pause();
    setStatus("busy");
    try {
      const blob = await cutSong(picked.file, start);
      const kept =
        invitationId && getBrowserSupabase() ? await uploadSong(blob, invitationId) : await keepLocalPhoto(blob);
      if (song) forget(song.url);
      onChange({ kind: "upload", name: picked.file.name.slice(0, 120), url: kept, startAt: 0, rightsConfirmed: true });
      setPicked(undefined);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  // Best effort, as for the photos: a published version may still play it until the next publish.
  function forget(ref: string) {
    if (isLocalPhoto(ref)) return void dropLocalPhoto(ref);
    const path = songPath(ref);
    if (path) void getBrowserSupabase()?.storage.from(SONG_BUCKET).remove([path]);
  }

  const small = "rounded-full border border-nuit/15 px-4 py-2 text-sm font-medium disabled:opacity-50";
  return (
    <div className="space-y-3 text-sm" data-song-file>
      <p className="font-medium">{s.title}</p>
      {song && !picked && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <bdi className="max-w-full truncate">♪ {song.name}</bdi>
          <button
            type="button"
            className="min-h-11 text-nuit/70 underline"
            onClick={() => {
              forget(song.url);
              onChange(undefined);
            }}
          >
            {s.remove}
          </button>
        </p>
      )}
      {picked ? (
        <div className="space-y-3 rounded-xl bg-ecume/60 p-4">
          <bdi className="block truncate font-medium">{picked.file.name}</bdi>
          <audio
            ref={audio}
            src={picked.url}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => e.currentTarget.currentTime > start + SONG_SECONDS && e.currentTarget.pause()}
          />
          {picked.seconds > SONG_SECONDS && (
            <label className="block">
              {fill(s.from, { time: clock(start) })}
              <input
                type="range"
                dir="ltr"
                min={0}
                max={Math.floor(picked.seconds - SONG_SECONDS)}
                value={start}
                className="mt-2 block h-8 w-full"
                onChange={(e) => {
                  audio.current?.pause();
                  setStart(Number(e.target.value));
                }}
              />
            </label>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
            {t.songRights}
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} onClick={listen} disabled={status === "busy"}>
              {playing ? s.pause : s.listen}
            </button>
            <button type="button" className="btn btn-primary" onClick={keep} disabled={!rights || status === "busy"}>
              {status === "busy" ? s.busy : s.keep}
            </button>
            <button type="button" className={small} onClick={() => setPicked(undefined)} disabled={status === "busy"}>
              {s.cancel}
            </button>
          </div>
        </div>
      ) : (
        <label className="btn btn-primary cursor-pointer focus-within:outline-2 focus-within:outline-offset-2">
          {song ? s.change : s.pick}
          <input
            type="file"
            // videos too: many have the song only as one, and it opens the iPhone's photo library beside its files
            accept="audio/*,video/*,.mp3,.m4a,.aac,.wav"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void pick(file);
            }}
          />
        </label>
      )}
      <p
        className={`text-xs ${status === "error" || status === "bad" ? "text-red-700" : "text-nuit/60"}`}
        role={status === "error" || status === "bad" ? "alert" : "status"}
      >
        {status === "error"
          ? s.error
          : status === "bad"
            ? fill(s.bad, { mb: SONG_MAX_PICK_BYTES / 1_000_000 })
            : song && !picked
              ? s.ready
              : fill(s.hint, { n: SONG_SECONDS })}
      </p>
    </div>
  );
}
