"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill } from "@/lib/site/url";
import {
  MAX_PHOTOS,
  newPhotoPath,
  PHOTO_BUCKET,
  PHOTO_MAX_PICK_BYTES,
  PHOTO_MAX_SIDE,
  photoPath,
} from "@/lib/invitations/photos";
import { getBrowserSupabase } from "@/lib/supabase/browser";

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
 * Uploads go straight from the device to Supabase Storage; the content keeps only the public URLs.
 */
export function PhotoField({ photos, invitationId, t, onChange }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const supabase = getBrowserSupabase();

  if (!invitationId || !supabase) {
    return (
      <div className="text-sm">
        <p className="font-medium">{t.photos}</p>
        <p className="mt-1 text-nuit/60">{t.photosSignIn}</p>
      </div>
    );
  }

  async function add(files: File[]) {
    if (!files.length || !supabase) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setStatus("full");
    setStatus("uploading");
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return setStatus("error");
    const added: string[] = [];
    let failed = false;
    for (const file of files.slice(0, room)) {
      try {
        if (!/^image\//.test(file.type) || file.size > PHOTO_MAX_PICK_BYTES) throw new Error("bad_file");
        const blob = await reduce(file);
        const path = newPhotoPath(uid, invitationId!, crypto.randomUUID());
        const up = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
        if (up.error) throw up.error;
        added.push(supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl);
      } catch {
        failed = true;
      }
    }
    if (added.length) onChange([...photos, ...added]);
    setStatus(failed ? "error" : files.length > room ? "full" : "idle");
  }

  function remove(i: number) {
    const url = photos[i];
    onChange(photos.filter((_, j) => j !== i));
    const path = photoPath(url);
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
          : fill(t.photosHint, { n: MAX_PHOTOS - 1 });

  return (
    <div className="text-sm">
      <p className="font-medium">{t.photos}</p>
      {photos.length > 0 && (
        <ul className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((url, i) => (
            <li key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- the host's own photo */}
              <img src={url} alt="" className="aspect-[4/5] w-full rounded-lg object-cover shadow-sm" />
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
