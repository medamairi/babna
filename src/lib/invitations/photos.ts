/**
 * The host's own photos (Dec 22 2026, Mohamed: "yes go with it"): one couple photo shown in the template's photo
 * spot (the print, or the frame of the museum opening) and up to 6 more in a small gallery. Photos are reduced
 * on the device (WebP, max 1600 px) and stored in the public Supabase Storage bucket `invitation-photos`, under
 * `<user id>/<invitation id>/<file>`, so no paid service and no server work is needed.
 */
export const PHOTO_BUCKET = "invitation-photos";
/** Couple photo + 6 gallery photos. */
export const MAX_PHOTOS = 7;
/** Longest side after the device resize. */
export const PHOTO_MAX_SIDE = 1600;
/** Largest file the host can pick (it is reduced before upload). */
export const PHOTO_MAX_PICK_BYTES = 20_000_000;

const PHOTO_URL =
  /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/storage\/v1\/object\/public\/invitation-photos\/([0-9a-f-]{36}\/[0-9a-f-]{36}\/[a-z0-9-]{1,64}\.webp)$/;

/** Only photos from our own bucket can be shown on an invitation (no hot-linking of other sites' images). */
export const isPhotoUrl = (url: string) => PHOTO_URL.test(url);

/** Path inside the bucket, for deleting a photo the host removed. */
export const photoPath = (url: string) => PHOTO_URL.exec(url)?.[1];

/** `<user>/<invitation>/<random>.webp`: the first folder must be the uploader's id (storage policy). */
export const newPhotoPath = (userId: string, invitationId: string, random: string) =>
  `${userId}/${invitationId}/${random}.webp`;

/** The couple photo: the first photo, shown in the template's photo spot. */
export const couplePhoto = (gallery: string[]) => gallery[0];
/** The gallery photos: the others when the template has a photo spot, all of them otherwise. */
export const galleryPhotos = (gallery: string[], hasPhotoSpot: boolean) => (hasPhotoSpot ? gallery.slice(1) : gallery);

/**
 * A photo picked before the draft is in an account (Dec 23 2026, Mohamed: "Yes please good Idea"): the reduced
 * WebP stays in this browser's IndexedDB (src/lib/invitations/local-photos.ts) and the content holds
 * `local:<id>` in its place, until the draft moves to the account and the photo is uploaded.
 */
export const LOCAL_PHOTO_PREFIX = "local:";
export const isLocalPhoto = (ref: string) => ref.startsWith(LOCAL_PHOTO_PREFIX);
export const localPhotoId = (ref: string) => ref.slice(LOCAL_PHOTO_PREFIX.length);
export const localPhotoRef = (id: string) => `${LOCAL_PHOTO_PREFIX}${id}`;
/** The gallery without the photos still waiting on this device (what the server accepts). */
export const uploadedPhotos = (gallery: string[]) => gallery.filter((g) => !isLocalPhoto(g));
