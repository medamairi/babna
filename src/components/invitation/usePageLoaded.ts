"use client";

import { useEffect, useState } from "react";

/**
 * False until the page has finished loading. On a phone, everything the guest cannot see yet (the invitation under the
 * closed opening, the second photograph of an envelope) waits for it, so the code that answers the tap arrives first.
 */
export function usePageLoaded(): boolean {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let timer = 0;
    const done = () => {
      timer = window.setTimeout(() => setLoaded(true), 0);
    };
    if (document.readyState === "complete") done();
    else window.addEventListener("load", done, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", done);
    };
  }, []);
  return loaded;
}
