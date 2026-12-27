"use client";

import { useEffect, useState, useTransition } from "react";
import { setFavourite } from "@/lib/actions/favourites";
import { LOCAL_FAVOURITES_KEY } from "@/lib/invitations/draft";

export function readLocalFavourites(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_FAVOURITES_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function writeLocalFavourites(list: string[]) {
  try {
    localStorage.setItem(LOCAL_FAVOURITES_KEY, JSON.stringify([...new Set(list)]));
  } catch {}
}

/** Heart toggle: saved in the account when signed in, otherwise in this browser (merged at sign-in). */
export function FavouriteButton({
  code,
  initial = false,
  signedIn,
  labels,
}: {
  code: string;
  initial?: boolean;
  signedIn: boolean;
  labels: { add: string; remove: string };
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    if (!signedIn) setOn(readLocalFavourites().includes(code));
  }, [code, signedIn]);

  const toggle = () => {
    const next = !on;
    setOn(next);
    if (!signedIn) {
      const list = readLocalFavourites().filter((c) => c !== code);
      writeLocalFavourites(next ? [...list, code] : list);
      return;
    }
    start(async () => {
      const res = await setFavourite(code, next);
      if (!res.ok) {
        // Accounts not active yet: keep it in the browser instead.
        const list = readLocalFavourites().filter((c) => c !== code);
        writeLocalFavourites(next ? [...list, code] : list);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={on}
      aria-label={on ? labels.remove : labels.add}
      title={on ? labels.remove : labels.add}
      className="glass grid size-11 place-items-center rounded-full transition-transform hover:scale-105"
    >
      <svg
        aria-hidden
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={on ? "#e0457b" : "none"}
        stroke={on ? "#e0457b" : "var(--nuit)"}
        strokeWidth="2"
      >
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    </button>
  );
}
