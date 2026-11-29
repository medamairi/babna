"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const POLL_MS = 10_000; // NF-05: published edits visible within 10 seconds

/**
 * Real-time edits without sockets: poll a tiny, edge-cached version endpoint while the
 * page is visible (and when the tab comes back). On a new version, refresh the server
 * content in place and show the "Updated" banner.
 */
export function VersionWatcher({ slug, version, label }: { slug: string; version: number; label: string }) {
  const router = useRouter();
  const current = useRef(version);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/v/${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (!res.ok) return;
        const { v } = (await res.json()) as { v: number };
        if (v > current.current) {
          current.current = v;
          setUpdated(true);
          router.refresh();
        }
      } catch {
        // offline: try again next tick
      }
    }

    function loop() {
      if (stopped) return;
      timer = setTimeout(async () => {
        await check();
        loop();
      }, POLL_MS);
    }

    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    loop();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [slug, router]);

  if (!updated) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-between gap-3 px-4 py-2 text-sm text-white"
      style={{ background: "var(--inv-deep)" }}
    >
      <span>{label}</span>
      <button type="button" onClick={() => setUpdated(false)} aria-label="OK" className="rounded-full px-2">
        ✕
      </button>
    </div>
  );
}
