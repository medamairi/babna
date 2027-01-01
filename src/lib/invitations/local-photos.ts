"use client";

import { createInvitation, saveDraft } from "@/lib/actions/invitations";
import type { ActionResult } from "@/lib/actions/result";
import type { EditorDraft } from "@/lib/invitations/draft";
import {
  isLocalPhoto,
  localPhotoId,
  localPhotoRef,
  newPhotoPath,
  PHOTO_BUCKET,
  uploadedPhotos,
} from "@/lib/invitations/photos";
import { newSongPath, SONG_BUCKET } from "@/lib/song";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Photos picked before sign-in stay in this browser (IndexedDB keeps Blobs, on iPhone too) until the draft moves
 * to the account: then they are uploaded like any other photo and the `local:` refs are swapped for their URLs.
 * The host's song file waits in the same place.
 */
const DB = "babna";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Keeps a reduced photo on this device and returns the ref to put in the content. */
export async function keepLocalPhoto(blob: Blob): Promise<string> {
  const id = crypto.randomUUID();
  await run("readwrite", (s) => s.put(blob, id));
  return localPhotoRef(id);
}

export async function readLocalPhoto(ref: string): Promise<Blob | undefined> {
  return (await run<Blob | undefined>("readonly", (s) => s.get(localPhotoId(ref)))) ?? undefined;
}

export async function dropLocalPhoto(ref: string): Promise<void> {
  await run("readwrite", (s) => s.delete(localPhotoId(ref))).catch(() => undefined);
}

/** Uploads one reduced photo into the invitation's folder and returns its public URL. */
export const uploadPhoto = (blob: Blob, invitationId: string) =>
  upload(blob, invitationId, PHOTO_BUCKET, newPhotoPath, "image/webp");

/** Uploads the cut song into the invitation's folder and returns its public URL. */
export const uploadSong = (blob: Blob, invitationId: string) =>
  upload(blob, invitationId, SONG_BUCKET, newSongPath, "audio/mpeg");

async function upload(
  blob: Blob,
  invitationId: string,
  bucket: string,
  newPath: (userId: string, invitationId: string, random: string) => string,
  contentType: string,
): Promise<string> {
  const supabase = getBrowserSupabase();
  if (!supabase) throw new Error("no_supabase");
  const { data } = await supabase.auth.getUser();
  const uid = data.user?.id;
  if (!uid) throw new Error("signed_out");
  const path = newPath(uid, invitationId, crypto.randomUUID());
  const up = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType, cacheControl: "31536000", upsert: false });
  if (up.error) throw up.error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/**
 * Moves the browser draft into the account: creates the invitation without the photos still on this device,
 * uploads them into its folder, then saves the draft again with their URLs in the same order. A photo that fails
 * to upload is left out (the rest of the draft is never lost for it).
 */
export async function importLocalDraft(draft: EditorDraft): Promise<ActionResult<{ id: string; draft: EditorDraft }>> {
  const gallery = draft.content.gallery;
  const song = draft.content.song;
  const localSong = song?.kind === "upload" && isLocalPhoto(song.url) ? song : undefined;
  const created = await createInvitation({
    ...draft,
    content: { ...draft.content, gallery: uploadedPhotos(gallery), song: localSong ? undefined : song },
  });
  if (!created.ok) return created;
  const id = created.data.id;
  if (!localSong && !gallery.some(isLocalPhoto)) return { ok: true, data: { id, draft } };

  const done: string[] = [];
  const next: string[] = [];
  for (const ref of gallery) {
    if (!isLocalPhoto(ref)) {
      next.push(ref);
      continue;
    }
    try {
      const blob = await readLocalPhoto(ref);
      if (!blob) continue;
      next.push(await uploadPhoto(blob, id));
      done.push(ref);
    } catch {
      // left out: the host can add it again from the editor
    }
  }
  let keptSong = localSong ? undefined : song;
  if (localSong) {
    try {
      const blob = await readLocalPhoto(localSong.url);
      if (blob) {
        keptSong = { ...localSong, url: await uploadSong(blob, id) };
        done.push(localSong.url);
      }
    } catch {
      // left out, like a photo
    }
  }
  const saved: EditorDraft = { ...draft, content: { ...draft.content, gallery: next, song: keptSong } };
  if (next.length || keptSong) await saveDraft(id, saved);
  await Promise.all(done.map(dropLocalPhoto));
  return { ok: true, data: { id, draft: saved } };
}
