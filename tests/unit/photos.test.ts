import { describe, expect, it } from "vitest";
import { weddingContent } from "@/lib/content/schemas";
import { couplePhoto, galleryPhotos, isPhotoUrl, MAX_PHOTOS, newPhotoPath, photoPath } from "@/lib/invitations/photos";

const U = "11111111-1111-4111-8111-111111111111";
const I = "22222222-2222-4222-8222-222222222222";
const F = "33333333-3333-4333-8333-333333333333";
const url = (name = F) =>
  `https://noenxzjczabyagboasne.supabase.co/storage/v1/object/public/invitation-photos/${newPhotoPath(U, I, name)}`;

describe("host photos", () => {
  it("accepts only our bucket's WebP files", () => {
    expect(isPhotoUrl(url())).toBe(true);
    expect(photoPath(url())).toBe(`${U}/${I}/${F}.webp`);
    expect(isPhotoUrl("https://example.com/photo.webp")).toBe(false);
    expect(isPhotoUrl(url().replace("invitation-photos", "payment-proofs"))).toBe(false);
    expect(isPhotoUrl(url().replace("https://", "http://"))).toBe(false);
    expect(isPhotoUrl(url().replace(".webp", ".svg"))).toBe(false);
  });

  it("puts the first photo in the photo spot and the rest in the gallery", () => {
    const photos = [url("a"), url("b"), url("c")];
    expect(couplePhoto(photos)).toBe(photos[0]);
    expect(galleryPhotos(photos, true)).toEqual(photos.slice(1));
    expect(galleryPhotos(photos, false)).toEqual(photos);
  });

  it("limits the content to our photos, at most MAX_PHOTOS", () => {
    const base = {
      eventType: "wedding",
      partnerA: { fr: "Amira" },
      partnerB: { fr: "Youssef" },
      ceremonies: [
        { id: "c1", kind: "party", title: { fr: "Fête" }, startsAt: "2027-06-12T20:00:00+01:00", venueName: "Salle" },
      ],
    };
    expect(weddingContent.safeParse({ ...base, gallery: [url()] }).success).toBe(true);
    expect(weddingContent.safeParse({ ...base, gallery: ["https://example.com/a.jpg"] }).success).toBe(false);
    const many = Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => url(`p${i}`));
    expect(weddingContent.safeParse({ ...base, gallery: many }).success).toBe(false);
  });
});

describe("photos kept on the device before sign-in", () => {
  it("are not sent to the server and are not a blocking issue", async () => {
    const { isLocalPhoto, localPhotoRef, uploadedPhotos } = await import("@/lib/invitations/photos");
    const { listIssues } = await import("@/lib/invitations/editor-logic");
    const local = localPhotoRef("abc");
    expect(isLocalPhoto(local)).toBe(true);
    expect(isLocalPhoto(url())).toBe(false);
    expect(uploadedPhotos([local, url()])).toEqual([url()]);
    const content = {
      eventType: "wedding" as const,
      partnerA: { fr: "Amira" },
      partnerB: { fr: "Youssef" },
      ceremonies: [
        { id: "c1", kind: "party" as const, title: { fr: "Fête" }, startsAt: "2027-06-12T20:00:00+01:00", venueName: "Salle", timezone: "Africa/Tunis" },
      ],
    };
    const parsed = weddingContent.parse(content);
    expect(listIssues({ ...parsed, gallery: [local] })).toEqual([]);
  });
});
