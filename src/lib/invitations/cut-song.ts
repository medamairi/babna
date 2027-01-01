"use client";

import { SONG_MAX_PICK_BYTES, SONG_MAX_PICK_SECONDS, SONG_SECONDS } from "@/lib/song";

/** 32 kHz keeps everything a 96 kbit/s MP3 can hold, and a third less memory than 44.1 kHz while cutting. */
const RATE = 32000;
const KBPS = 96;
/** The passage loops: it comes in and goes out softly. */
const FADE_IN = 0.4;
const FADE_OUT = 2;

/** Length of the picked file in seconds; refuses what is not a sound, or is too big to cut on a phone. */
export async function songLength(file: File, url: string): Promise<number> {
  if (file.size > SONG_MAX_PICK_BYTES) throw new Error("too_big");
  const audio = new Audio();
  audio.preload = "metadata";
  const seconds = await new Promise<number>((resolve, reject) => {
    audio.onloadedmetadata = () => resolve(audio.duration);
    audio.onerror = () => reject(new Error("not_audio"));
    audio.src = url;
  });
  audio.removeAttribute("src");
  if (!(seconds > 1)) throw new Error("not_audio");
  if (seconds > SONG_MAX_PICK_SECONDS) throw new Error("too_big");
  return seconds;
}

const toInt16 = (from: Float32Array, gain: (i: number) => number) => {
  const out = new Int16Array(from.length);
  for (let i = 0; i < from.length; i++) out[i] = Math.max(-1, Math.min(1, from[i] * gain(i))) * 32767;
  return out;
};

/** Keeps SONG_SECONDS from `start` and turns them into a small stereo MP3, on the device (about 1 MB). */
export async function cutSong(file: File, start: number): Promise<Blob> {
  const song = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await file.arrayBuffer());
  const from = Math.min(Math.floor(start * song.sampleRate), Math.max(0, song.length - song.sampleRate));
  const to = Math.min(song.length, from + SONG_SECONDS * song.sampleRate);
  const n = to - from;
  const gain = (i: number) =>
    Math.min(1, i / (FADE_IN * song.sampleRate), (n - i) / Math.min(n / 2, FADE_OUT * song.sampleRate));
  const left = toInt16(song.getChannelData(0).subarray(from, to), gain);
  const right = song.numberOfChannels > 1 ? toInt16(song.getChannelData(1).subarray(from, to), gain) : left;

  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(2, song.sampleRate, KBPS);
  const parts: BlobPart[] = [];
  const keep = (bytes: Uint8Array) => {
    if (bytes.length) parts.push(new Uint8Array(bytes));
  };
  const STEP = 1152 * 60; // about 2 s of music, then the screen gets a turn
  for (let i = 0; i < n; i += STEP) {
    keep(encoder.encodeBuffer(left.subarray(i, i + STEP), right.subarray(i, i + STEP)));
    await new Promise((r) => setTimeout(r));
  }
  keep(encoder.flush());
  return new Blob(parts, { type: "audio/mpeg" });
}
