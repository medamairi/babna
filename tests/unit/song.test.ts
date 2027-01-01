import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newContent } from "@/lib/invitations/draft";
import { listIssues } from "@/lib/invitations/editor-logic";
import { isSongUrl, newSongPath, songEmbed, songPath } from "@/lib/song";
import { songFile, TRACKS } from "@/lib/songs";
import ar from "@/messages/ar.json";
import fr from "@/messages/fr.json";

const player = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0";

describe("song link", () => {
  it("reads every kind of YouTube link", () => {
    for (const link of [
      "https://youtu.be/dQw4w9WgXcQ?si=abc",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com/shorts/dQw4w9WgXcQ",
    ])
      expect(songEmbed(link)?.src, link).toBe(player);
    expect(songEmbed("https://youtu.be/dQw4w9WgXcQ", 42)?.src).toBe(`${player}&start=42`);
  });
  it("reads a SoundCloud track", () => {
    expect(songEmbed("https://soundcloud.com/artist/song?utm=1")).toEqual({
      kind: "soundcloud",
      src: "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Fsong&auto_play=true",
    });
  });
  it("refuses what has no song", () => {
    for (const link of [
      "",
      "youtube",
      "https://www.youtube.com/@channel",
      "https://youtu.be/abc",
      "https://on.soundcloud.com/xyz",
      "https://soundcloud.com/artist",
      "https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ",
      "javascript:alert(1)//youtu.be/dQw4w9WgXcQ",
    ])
      expect(songEmbed(link), link).toBeNull();
  });
});

describe("suggested songs", () => {
  const song = { kind: "library" as const, track: TRACKS[0].id };
  it("has a file, a source page and its words in both languages for each", () => {
    for (const { id, page } of TRACKS) {
      expect(existsSync(`public/songs/${id}.mp3`), id).toBe(true);
      expect(page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      for (const words of [fr, ar]) expect(words.editor.songList.tracks[id], id).toBeTruthy();
    }
    expect(new Set(TRACKS.map(({ id }) => id)).size).toBe(TRACKS.length);
  });
  it("plays from our own site, and is enough by itself", () => {
    expect(songFile(song)).toEqual({ url: `/api/songs/${song.track}`, startAt: 0 });
    expect(listIssues({ ...newContent("wedding"), song })).not.toContain("song");
  });
  it("leaves an invitation online without music when its song left the list", () => {
    expect(songFile({ ...song, track: "gone" }).url).toBeUndefined();
    expect(listIssues({ ...newContent("wedding"), song: { ...song, track: "../x" } })).toContain("song");
  });
});

describe("old song link", () => {
  it("still opens its player", () => {
    const old = { kind: "link" as const, url: "https://youtu.be/dQw4w9WgXcQ", startAt: 0 };
    expect(listIssues({ ...newContent("wedding"), song: old })).not.toContain("song");
  });
});

describe("song file", () => {
  const id = "11111111-2222-4333-8444-555555555555";
  const url = (bucket: string) => `https://x.supabase.co/storage/v1/object/public/${bucket}/${newSongPath(id, id, id)}`;
  it("only plays from our own bucket", () => {
    expect(isSongUrl(url("invitation-songs"))).toBe(true);
    expect(songPath(url("invitation-songs"))).toBe(`${id}/${id}/${id}.mp3`);
    for (const bad of [url("invitation-photos"), "https://x.example/song.mp3", `local:${id}`])
      expect(isSongUrl(bad), bad).toBe(false);
  });
  it("does not block checkout while it waits on this device", () => {
    const base = newContent("wedding");
    const song = (u: string) => ({
      ...base,
      song: { kind: "upload" as const, name: "a.mp3", url: u, startAt: 0, rightsConfirmed: true as const },
    });
    expect(listIssues(song(`local:${id}`))).not.toContain("song");
    expect(listIssues(song("https://x.example/song.mp3"))).toContain("song");
  });
});
