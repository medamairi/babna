import type { InvitationContent } from "@/lib/content/schemas";

/**
 * Songs we suggest (Mohamed, Jan 1 2027: "can we make some suggestion? I mean we add a list of songs").
 *
 * RULE: only recordings whose licence clearly allows commercial use, with their source page and licence here. All of
 * these are by Kevin MacLeod (incompetech.com), under Creative Commons Attribution 3.0: free for commercial use as long
 * as the author is named. The name is at the end of the invitation and on the credits page; the licence also asks to say
 * that we changed the recording (cut to 90 s, faded, same loudness for all).
 *
 * Files: public/songs/<id>.mp3, made by scripts/songs/build.sh. Never reuse the id of another recording.
 */
export const TRACK_LICENCE = { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" };
export const TRACK_AUTHOR = "Kevin MacLeod (incompetech.com)";

export const MOODS = ["romantic", "oriental", "party", "pro"] as const;

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const list = [
  { id: "canon-in-d", title: "Canon in D Major", mood: "romantic", page: "Canon_in_D_Major_(ISRC_USUAN1100301).mp3" },
  { id: "gymnopedie-1", title: "Gymnopédie No. 1", mood: "romantic", page: "Gymnopedie_No._1_(ISRC_USUAN1100787).mp3" },
  {
    id: "there-is-romance",
    title: "There is Romance",
    mood: "romantic",
    page: "There_is_Romance_(ISRC_USUAN1100044).mp3",
  },
  {
    id: "bridal-chorus",
    title: "Wagner Bridal Chorus",
    mood: "romantic",
    page: "Wagner_Bridal_Chorus_-_piano_(ISRC_USUAN1100022).mp3",
  },
  { id: "desert-city", title: "Desert City", mood: "oriental", page: "Desert_City_(ISRC_USUAN1100564).mp3" },
  { id: "mystery-bazaar", title: "Mystery Bazaar", mood: "oriental", page: "Mystery_Bazaar_(ISRC_USUAN1700005).mp3" },
  { id: "tabuk", title: "Tabuk", mood: "oriental", page: "Tabuk_(ISRC_USUAN1100818).mp3" },
  { id: "life-of-riley", title: "Life of Riley", mood: "party", page: "Life_of_Riley_(ISRC_USUAN1400054).mp3" },
  { id: "carefree", title: "Carefree", mood: "party", page: "Carefree_(ISRC_USUAN1400037).mp3" },
  {
    id: "beachfront-celebration",
    title: "Beachfront Celebration",
    mood: "party",
    page: "Beachfront_Celebration_(ISRC_USUAN1200022).mp3",
  },
  { id: "clear-air", title: "Clear Air", mood: "pro", page: "Clear_Air_(ISRC_USUAN1100626).mp3" },
  {
    id: "somewhere-sunny",
    title: "Somewhere Sunny",
    mood: "pro",
    page: "Somewhere_Sunny_(ver_2)_(ISRC_USUAN1100567).mp3",
  },
  { id: "groundwork", title: "Groundwork", mood: "pro", page: "Groundwork_(ISRC_USUAN1500072).mp3" },
] as const satisfies readonly { id: string; title: string; mood: (typeof MOODS)[number]; page: string }[];

export type TrackId = (typeof list)[number]["id"];
export const TRACKS = list.map((track) => ({ ...track, page: COMMONS + track.page }));
export const findTrack = (id: string) => TRACKS.find((track) => track.id === id);
/** Through a small route, because iPhones want the file in pieces (src/app/api/songs/[id]/route.ts). */
export const trackUrl = (id: string) => `/api/songs/${id}`;

/** The file that starts with the opening: a suggested song or the host's own. */
export function songFile(song: InvitationContent["song"]): { url?: string; startAt: number } {
  if (song?.kind === "upload") return { url: song.url, startAt: song.startAt };
  const track = song?.kind === "library" && findTrack(song.track);
  return { url: track ? trackUrl(track.id) : undefined, startAt: 0 };
}
