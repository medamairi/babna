import type { InvitationContent } from "@/lib/content/schemas";

/**
 * Songs we suggest (Mohamed, Jan 1 2027: "can we make some suggestion? I mean we add a list of songs").
 *
 * RULE: only recordings whose licence clearly allows commercial use, with their source page and licence here. All of
 * these are by Kevin MacLeod (incompetech.com), under Creative Commons Attribution 4.0: free for commercial use as long
 * as the author is named. The name is at the end of the invitation and on the credits page; the licence also asks to say
 * that we changed the recording (cut to 90 s, faded, same loudness for all).
 *
 * Files: public/songs/<id>.mp3, made by scripts/songs/build.sh. Never reuse the id of another recording.
 */
export const TRACK_LICENCE = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" };
export const TRACK_AUTHOR = "Kevin MacLeod (incompetech.com)";

export const MOODS = ["wedding", "party"] as const;

const SOURCE = "https://incompetech.com/music/royalty-free/index.html?isrc=";
const list = [
  { id: "canon-in-d", title: "Canon in D Major", mood: "wedding", isrc: "USUAN1100301" },
  { id: "canon-harps", title: "Canon in D for Two Renaissance Harps", mood: "wedding", isrc: "USUAN2000014" },
  { id: "bridal-chorus", title: "Wagner Bridal Chorus - piano", mood: "wedding", isrc: "USUAN1100022" },
  { id: "bridal-chorus-organ", title: "Wagner Bridal Chorus", mood: "wedding", isrc: "USUAN1100021" },
  { id: "there-is-romance", title: "There is Romance", mood: "wedding", isrc: "USUAN1100044" },
  { id: "heartwarming", title: "Heartwarming", mood: "wedding", isrc: "USUAN1100207" },
  { id: "reunited", title: "Reunited", mood: "wedding", isrc: "USUAN1200068" },
  { id: "two-together", title: "Two Together", mood: "wedding", isrc: "USUAN1100031" },
  { id: "eternal-hope", title: "Eternal Hope", mood: "wedding", isrc: "USUAN1100238" },
  { id: "enchanted-journey", title: "Enchanted Journey", mood: "wedding", isrc: "USUAN1100799" },
  { id: "gymnopedie-1", title: "Gymnopédie No. 1", mood: "wedding", isrc: "USUAN1100787" },
  { id: "prelude-in-c", title: "Prelude in C (BWV 846)", mood: "wedding", isrc: "USUAN1100689" },
  { id: "life-of-riley", title: "Life of Riley", mood: "party", isrc: "USUAN1400054" },
  { id: "carefree", title: "Carefree", mood: "party", isrc: "USUAN1400037" },
  { id: "beachfront-celebration", title: "Beachfront Celebration", mood: "party", isrc: "USUAN1200022" },
] as const satisfies readonly { id: string; title: string; mood: (typeof MOODS)[number]; isrc: string }[];

export type TrackId = (typeof list)[number]["id"];
export const TRACKS = list.map((track) => ({ ...track, page: SOURCE + track.isrc }));
export const findTrack = (id: string) => TRACKS.find((track) => track.id === id);
/** Through a small route, because iPhones want the file in pieces (src/app/api/songs/[id]/route.ts). */
export const trackUrl = (id: string) => `/api/songs/${id}`;

/** The file that starts with the opening: a suggested song or the host's own. */
export function songFile(song: InvitationContent["song"]): { url?: string; startAt: number } {
  if (song?.kind === "upload") return { url: song.url, startAt: song.startAt };
  const track = song?.kind === "library" && findTrack(song.track);
  return { url: track ? trackUrl(track.id) : undefined, startAt: 0 };
}
