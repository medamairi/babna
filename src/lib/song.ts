export interface SongEmbed {
  src: string;
  kind: "youtube" | "soundcloud";
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Links are no longer offered (Mohamed, Jan 1 2027); an invitation that already has one keeps its player.
 *
 * Player address for the host's song link, or null when the link is not one video or track. SoundCloud's short links
 * (on.soundcloud.com) only work in a browser, not in its player, so they are refused.
 */
export function songEmbed(link: string, startAt = 0): SongEmbed | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : ["shorts", "embed", "live", "v", "e"].includes(parts[0])
          ? parts[1]
          : url.searchParams.get("v");
    if (!id || !YOUTUBE_ID.test(id)) return null;
    const start = Math.floor(startAt);
    return {
      kind: "youtube",
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${start > 0 ? `&start=${start}` : ""}`,
    };
  }
  if (host === "soundcloud.com" && parts.length >= 2) {
    // without the query, which only holds sharing marks
    const track = `https://soundcloud.com/${parts.join("/")}`;
    return {
      kind: "soundcloud",
      src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(track)}&auto_play=true`,
    };
  }
  return null;
}

/**
 * The host's own song as a file (Jan 1 2027): only a file can start with the opening, YouTube and SoundCloud do not
 * allow a hidden player. The device keeps one passage and turns it into a small MP3 (src/lib/invitations/cut-song.ts),
 * so the free storage and traffic hold many invitations. Stored like the photos, in `invitation-songs`.
 */
export const SONG_BUCKET = "invitation-songs";
/** Longest passage kept, in seconds; it plays in a loop. */
export const SONG_SECONDS = 90;
/** Largest and longest file the host can pick (a phone holds the whole song in memory to cut it). */
export const SONG_MAX_PICK_BYTES = 80_000_000;
export const SONG_MAX_PICK_SECONDS = 600;

const SONG_URL =
  /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/storage\/v1\/object\/public\/invitation-songs\/([0-9a-f-]{36}\/[0-9a-f-]{36}\/[a-z0-9-]{1,64}\.mp3)$/;

/** Only songs from our own bucket play on an invitation. */
export const isSongUrl = (url: string) => SONG_URL.test(url);
/** Path inside the bucket, for deleting a song the host removed. */
export const songPath = (url: string) => SONG_URL.exec(url)?.[1];
/** The first folder must be the uploader's id (storage policy). */
export const newSongPath = (userId: string, invitationId: string, random: string) =>
  `${userId}/${invitationId}/${random}.mp3`;
