"use client";

import { useEffect, useState } from "react";
import { readLocalFavourites } from "@/components/site/FavouriteButton";
import { mergeFavourites } from "@/lib/actions/favourites";
import { LOCAL_FAVOURITES_KEY } from "@/lib/invitations/draft";

/** After sign-in, move favourites saved in this browser into the account (F-TPL-02). */
export function FavouritesMerger({ label }: { label: string }) {
  const [merged, setMerged] = useState(0);
  useEffect(() => {
    const local = readLocalFavourites();
    if (!local.length) return;
    void mergeFavourites(local).then((res) => {
      if (res.ok) {
        try {
          localStorage.removeItem(LOCAL_FAVOURITES_KEY);
        } catch {}
        setMerged(res.data);
      }
    });
  }, []);
  if (!merged) return null;
  return (
    <p role="status" className="mt-4 rounded-xl bg-ecume p-3 text-sm">
      {merged} {label}
    </p>
  );
}
