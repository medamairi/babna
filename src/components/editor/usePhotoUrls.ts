"use client";

import { useEffect, useState } from "react";
import { isLocalPhoto } from "@/lib/invitations/photos";
import { readLocalPhoto } from "@/lib/invitations/local-photos";

/**
 * Addresses an <img> can show for the gallery: photos still on this device (`local:` refs) become object URLs,
 * uploaded photos stay as they are. Returns the lookup; undefined = a local photo not read (yet).
 */
export function usePhotoResolver(gallery: string[]): (ref: string) => string | undefined {
  const [urls, setUrls] = useState<Record<string, string | null>>({});

  const key = gallery.filter(isLocalPhoto).join("|");
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const made: string[] = [];
    void Promise.all(
      key.split("|").map(async (ref) => {
        const blob = await readLocalPhoto(ref).catch(() => undefined);
        const url = blob ? URL.createObjectURL(blob) : null;
        if (url) made.push(url);
        return [ref, url] as const;
      }),
    ).then((pairs) => {
      if (alive) setUrls(Object.fromEntries(pairs));
      else made.forEach((u) => URL.revokeObjectURL(u));
    });
    return () => {
      alive = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [key]);

  return (ref) => (isLocalPhoto(ref) ? (urls[ref] ?? undefined) : ref);
}

/** The gallery with every photo showable, the ones not readable (yet) left out. */
export const shownPhotos = (gallery: string[], resolve: (ref: string) => string | undefined) =>
  gallery.flatMap((g) => {
    const url = resolve(g);
    return url ? [url] : [];
  });
