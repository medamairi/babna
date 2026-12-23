"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill } from "@/lib/site/url";
import { dropLocalPhoto, keepLocalPhoto, readLocalPhoto, uploadPhoto } from "@/lib/invitations/local-photos";
import {
  isLocalPhoto,
  MAX_PHOTOS,
  PHOTO_BUCKET,
  PHOTO_MAX_PICK_BYTES,
  PHOTO_MAX_SIDE,
  photoPath,
} from "@/lib/invitations/photos";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { usePhotoResolver } from "./usePhotoUrls";

type Status = "idle" | "uploading" | "error" | "full";

interface Props {
  photos: string[];
  /** The invitation's id once it is in the account; undefined while the draft lives in this browser. */
  invitationId?: string;
  t: Dictionary["editor"];
  onChange: (photos: string[]) => void;
}

/** Reduces a photo on the device: WebP, longest side PHOTO_MAX_SIDE, EXIF orientation applied. */
async function reduce(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.82));
  if (blob?.type === "image/webp") return blob;
  // No Safari, so no iPhone, can write WebP: it hands back a PNG, which the bucket refuses. Those browsers fetch an
  // encoder (about 150 KB) with the first photo.
  const { default: encode } = await import("@jsquash/webp/encode.js");
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return new Blob([await encode(pixels, { quality: 82 })], { type: "image/webp" });
}

/**
 * The host's photos: the first is the couple photo (the template's photo spot), the others make the gallery.
 * In the account, uploads go straight from the device to Supabase Storage and the content keeps the public URLs.
 * Before sign-in (Dec 23 2026) the photos stay on this device and show in the preview; they are uploaded when the
 * draft moves to the account (src/lib/invitations/local-photos.ts).
 */
export function PhotoField({ photos, invitationId, t, onChange }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const resolve = usePhotoResolver(photos);
  const online = Boolean(invitationId && getBrowserSupabase());

  // A photo still on this device in a draft that is now in the account (an upload that failed when it moved):
  // upload it now and put its URL in its place.
  const pending = online ? photos.filter(isLocalPhoto).join("|") : "";
  useEffect(() => {
    if (!pending) return;
    let alive = true;
    void (async () => {
      const swaps: Record<string, string> = {};
      for (const ref of pending.split("|")) {
        const blob = await readLocalPhoto(ref).catch(() => undefined);
        if (!blob) continue;
        swaps[ref] = await uploadPhoto(blob, invitationId!).catch(() => "");
      }
      if (!alive) return;
      onChange(photos.flatMap((p) => (isLocalPhoto(p) ? (swaps[p] ? [swaps[p]] : []) : [p])));
      await Promise.all(Object.keys(swaps).filter((r) => swaps[r]).map(dropLocalPhoto));
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per set of pending photos
  }, [pending, invitationId]);

  async function add(files: File[]) {
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setStatus("full");
    setStatus("uploading");
    const added: string[] = [];
    let failed = false;
    for (const file of files.slice(0, room)) {
      try {
        if (!/^image\//.test(file.type) || file.size > PHOTO_MAX_PICK_BYTES) throw new Error("bad_file");
        const blob = await reduce(file);
        added.push(online ? await uploadPhoto(blob, invitationId!) : await keepLocalPhoto(blob));
      } catch {
        failed = true;
      }
    }
    if (added.length) onChange([...photos, ...added]);
    setStatus(failed ? "error" : files.length > room ? "full" : "idle");
  }

  function remove(i: number) {
    const ref = photos[i];
    onChange(photos.filter((_, j) => j !== i));
    if (isLocalPhoto(ref)) return void dropLocalPhoto(ref);
    const path = photoPath(ref);
    const supabase = getBrowserSupabase();
    // Best effort: a published version may still show it until the next publish, so a failure is harmless.
    if (path && supabase) void supabase.storage.from(PHOTO_BUCKET).remove([path]);
  }

  function makeFirst(i: number) {
    onChange([photos[i], ...photos.filter((_, j) => j !== i)]);
  }

  const hint =
    status === "uploading"
      ? t.photosUploading
      : status === "error"
        ? t.photosError
        : status === "full"
          ? fill(t.photosFull, { n: MAX_PHOTOS })
          : fill(online ? t.photosHint : t.photosLocal, { n: MAX_PHOTOS - 1 });

  return (
    <div className="text-sm">
      <p className="font-medium">{t.photos}</p>
      {photos.length > 0 && (
        <ul className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((ref, i) => (
            <li key={ref} className="relative">
              {resolve(ref) ? (
                // eslint-disable-next-line @next/next/no-img-element -- the host's own photo
                <img src={resolve(ref)} alt="" className="aspect-[4/5] w-full rounded-lg object-cover shadow-sm" />
              ) : (
                <div className="aspect-[4/5] w-full animate-pulse rounded-lg bg-nuit/5" />
              )}
              {i === 0 && (
                <span className="absolute start-1 top-1 rounded-full bg-surface/90 px-2 py-0.5 text-[0.65rem] font-medium">
                  {t.photosCouple}
                </span>
              )}
              <div className="mt-1 flex flex-wrap gap-x-2 text-xs">
                {i > 0 && (
                  <button type="button" className="text-bleu underline" onClick={() => makeFirst(i)}>
                    {t.photosMakeCouple}
                  </button>
                )}
                <button type="button" className="text-nuit/60 underline" onClick={() => remove(i)}>
                  {t.photosRemove}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MAX_PHOTOS && (
        <input
          type="file"
          accept="image/*"
          multiple
          aria-label={t.photosAdd}
          disabled={status === "uploading"}
          className="mt-3 text-sm file:me-3 file:rounded-full file:border-0 file:bg-ecume file:px-4 file:py-2 file:text-nuit"
          onChange={(e) => {
            // Copy first: clearing the input empties its live FileList (so the same photo can be picked again).
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void add(files);
          }}
        />
      )}
      <p className={`mt-1 ${status === "error" ? "text-red-700" : "text-nuit/60"}`} role={status === "error" ? "alert" : "status"}>
        {hint}
      </p>
    </div>
  );
}
