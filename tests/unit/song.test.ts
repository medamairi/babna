import { describe, expect, it } from "vitest";
import { newContent } from "@/lib/invitations/draft";
import { listIssues } from "@/lib/invitations/editor-logic";
import { isSongUrl, newSongPath, readSongLink, songEmbed, songPath } from "@/lib/song";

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

describe("pasted song link", () => {
  const clean = { url: "https://youtu.be/dQw4w9WgXcQ", startAt: 0 };
  it("finds the video in every usual paste", () => {
    for (const text of [
      "https://youtu.be/dQw4w9WgXcQ?si=Ab_c-1",
      "  https://youtu.be/dQw4w9WgXcQ?feature=shared\n",
      "https://youtube.com/watch?v=dQw4w9WgXcQ&feature=shared",
      "https://www.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ&list=RD1&index=2",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ&pp=ygUE",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=x",
      "https://youtube.com/shorts/dQw4w9WgXcQ?si=x",
      "https://www.youtube.com/live/dQw4w9WgXcQ?si=x",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "http://youtu.be/dQw4w9WgXcQ",
      "youtu.be/dQw4w9WgXcQ",
      "www.youtube.com/watch?v=dQw4w9WgXcQ",
      "HTTPS://YouTu.be/dQw4w9WgXcQ",
      "Écoute « Notre chanson » sur YouTube https://youtu.be/dQw4w9WgXcQ?si=x merci",
      "(https://youtu.be/dQw4w9WgXcQ).",
      "https://www.youtube.com/@artist https://youtu.be/dQw4w9WgXcQ",
    ])
      expect(readSongLink(text), text).toEqual(clean);
  });
  it("starts where the link says", () => {
    for (const [mark, startAt] of [
      ["t=42", 42],
      ["t=42s", 42],
      ["t=1m10s", 70],
      ["t=1h2m3s", 3723],
      ["start=5", 5],
      ["t=abc", 0],
    ] as const)
      expect(readSongLink(`https://youtu.be/dQw4w9WgXcQ?${mark}`), mark).toEqual({ ...clean, startAt });
  });
  it("refuses what is not one video", () => {
    for (const text of [
      "",
      "notre chanson",
      "https://www.youtube.com/playlist?list=PL1",
      "https://youtube.com/@artist",
      "https://open.spotify.com/track/1",
      "https://evil.example/?u=youtu.be",
    ])
      expect(readSongLink(text), text).toBeNull();
  });
  it("is enough by itself", () => {
    const draft = { ...newContent("wedding"), song: { kind: "link" as const, ...clean } };
    expect(listIssues(draft)).not.toContain("song");
    expect(listIssues({ ...draft, song: { ...draft.song, url: "notre chanson" } })).toContain("song");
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
