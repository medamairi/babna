"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationContent } from "@/lib/content/schemas";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { readSongLink, songEmbed } from "@/lib/song";

type Link = Extract<NonNullable<InvitationContent["song"]>, { kind: "link" }>;
type Check = { url: string; state: "ok" | "gone" | "blocked" | "unknown"; title?: string; picture?: string };

/**
 * What YouTube says of the video: its title, so the host sees it is the right song, or that it cannot be played here.
 * No answer (offline, YouTube busy) says nothing against the link.
 */
async function askYouTube(url: string, signal: AbortSignal): Promise<Check> {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal });
  if (res.status === 400 || res.status === 404) return { url, state: "gone" };
  if (res.status === 401 || res.status === 403) return { url, state: "blocked" };
  if (!res.ok) return { url, state: "unknown" };
  const { title, thumbnail_url } = (await res.json()) as { title?: string; thumbnail_url?: string };
  return {
    url,
    state: "ok",
    title,
    picture: thumbnail_url?.startsWith("https://i.ytimg.com/") ? thumbnail_url : undefined,
  };
}

/** The host's song: one YouTube link to paste, nothing else to fill in (a SoundCloud link works too). */
export function SongField({
  song,
  t,
  onChange,
}: {
  song?: Link;
  t: Dictionary["editor"];
  onChange: (song: Link | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [check, setCheck] = useState<Check>();
  const embed = song && songEmbed(song.url);
  const asked = embed?.kind === "youtube" ? song!.url : undefined;
  const answer = check?.url === asked ? check : undefined;

  useEffect(() => {
    if (!asked) return;
    const stop = new AbortController();
    askYouTube(asked, stop.signal)
      .catch((): Check => ({ url: asked, state: "unknown" }))
      .then((c) => !stop.signal.aborted && setCheck(c));
    return () => stop.abort();
  }, [asked]);

  const take = (text: string) => {
    if (!text.trim()) return onChange(undefined);
    onChange({ kind: "link", ...(readSongLink(text) ?? { url: text.trim(), startAt: 0 }) });
  };

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) return take(text);
    } catch {
      // the browser said no: the field is ready for a long press instead
    }
    input.current?.focus();
  }

  const problem =
    song && !embed
      ? t.songInvalid
      : answer?.state === "gone"
        ? t.songGone
        : answer?.state === "blocked"
          ? t.songBlocked
          : undefined;
  const side = "min-h-11 shrink-0 rounded-full border border-nuit/15 px-4 text-sm font-medium";
  return (
    <div className="space-y-2 text-sm" data-song-field>
      <label htmlFor="song-link" className="font-medium">
        {t.songLink}
      </label>
      <div className="flex items-center gap-2">
        <input
          id="song-link"
          ref={input}
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          placeholder="https://youtu.be/…"
          aria-describedby="song-link-help"
          aria-invalid={Boolean(problem)}
          className="field min-w-0"
          value={song?.url ?? ""}
          onChange={(e) => take(e.target.value)}
        />
        {song ? (
          <button type="button" className={side} onClick={() => onChange(undefined)}>
            {t.songRemove}
          </button>
        ) : (
          <button type="button" className={side} onClick={paste}>
            {t.songPaste}
          </button>
        )}
      </div>
      {embed && !problem && (answer?.title || embed.kind === "soundcloud") && (
        <div className="flex items-center gap-3 rounded-xl bg-ecume/60 p-2">
          {answer?.picture && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube's own picture of the video
            <img src={answer.picture} alt="" className="aspect-video w-20 shrink-0 rounded-md object-cover" />
          )}
          <p className="min-w-0">
            <span className="block text-xs text-nuit/60">✓ {t.songReady}</span>
            <bdi className="line-clamp-2 font-medium">{answer?.title ?? song.url.replace("https://", "")}</bdi>
          </p>
        </div>
      )}
      <p
        id="song-link-help"
        className={`text-xs ${problem ? "text-red-700" : "text-nuit/60"}`}
        role={problem ? "alert" : "status"}
      >
        {problem ?? (asked && !answer ? t.songChecking : t.songHint)}
      </p>
      {embed?.kind === "youtube" && !problem && (
        <label className="flex items-center gap-2">
          {t.songStart}
          <input
            type="number"
            min={0}
            inputMode="numeric"
            className="w-20 rounded-lg border border-nuit/15 px-2 py-1"
            value={song!.startAt ?? 0}
            onChange={(e) => onChange({ ...song!, startAt: Math.max(0, Number(e.target.value) || 0) })}
          />
        </label>
      )}
    </div>
  );
}
