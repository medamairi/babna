import { describe, expect, it } from "vitest";
import { songEmbed } from "@/lib/song";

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
