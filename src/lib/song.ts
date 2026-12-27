export interface SongEmbed {
  src: string;
  kind: "youtube" | "soundcloud";
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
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
  if (host === "youtu.be" || host === "youtube.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : ["shorts", "embed", "live"].includes(parts[0])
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
    return { kind: "soundcloud", src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(track)}&auto_play=true` };
  }
  return null;
}
