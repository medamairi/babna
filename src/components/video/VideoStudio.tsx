"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { requestOpeningVideo, type OpeningVideo } from "@/lib/actions/videos";
import type { Dictionary } from "@/lib/i18n/dictionaries";

interface Props {
  invitationId: string;
  slug: string;
  languages: ("fr" | "ar")[];
  defaultLang: "fr" | "ar";
  video: OpeningVideo | null;
  /** "The film stays available 30 days". */
  keep: string;
  t: Dictionary["video"];
}

const CHECK_MS = 15_000;

/** The customer's film of the opening: ask for it, wait, then watch, save or share it. */
export function VideoStudio({ invitationId, slug, languages, defaultLang, video, keep, t }: Props) {
  const router = useRouter();
  const [lang, setLang] = useState(defaultLang);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [file, setFile] = useState<File | null>(null);
  const working = video?.status === "queued" || video?.status === "rendering";
  const ready = video?.status === "ready" && video.url;

  useEffect(() => {
    if (!working) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, CHECK_MS);
    return () => window.clearInterval(id);
  }, [working, router]);

  // Phones open their share sheet (WhatsApp, Instagram, save to photos) only right after a tap: the file must be there before.
  const url = ready || null;
  useEffect(() => {
    if (!url || typeof navigator.canShare !== "function") return;
    const stop = new AbortController();
    fetch(url, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        const f = new File([b], `babna-${slug}.mp4`, { type: "video/mp4" });
        if (navigator.canShare({ files: [f] })) setFile(f);
      })
      .catch(() => {}); // the download link still works
    return () => stop.abort();
  }, [url, slug]);

  function make() {
    setError(null);
    start(async () => {
      const r = await requestOpeningVideo({ invitationId, lang });
      if (!r.ok) setError((t.errors as Record<string, string>)[r.error] ?? t.errors.server);
      router.refresh();
    });
  }

  return (
    <div className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,300px)_1fr]">
      {ready ? (
        <video src={ready} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded-3xl bg-nuit/5 shadow-lg" />
      ) : (
        <div className="flex aspect-[9/16] w-full items-center justify-center rounded-3xl bg-nuit/5">
          {working && <span aria-hidden className="h-10 w-10 rounded-full border-4 border-nuit/15 border-t-lagune motion-safe:animate-spin" />}
        </div>
      )}
      <div className="space-y-5">
        <div role="status" className="space-y-2">
          {working && <p>{t.working}</p>}
          {video?.status === "failed" && !error && <p className="text-red-700">{t.failed}</p>}
          {ready && video.outdated && <p className="rounded-xl bg-amber-50 p-4 text-amber-900">{t.outdated}</p>}
          {error && <p className="text-red-700">{error}</p>}
        </div>
        {ready && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <a href={video.downloadUrl ?? ready} className="btn btn-primary">
                {t.download}
              </a>
              {file && (
                <button
                  type="button"
                  onClick={() => void navigator.share({ files: [file] }).catch(() => {})}
                  className="rounded-full border border-nuit/15 px-6 py-3 font-medium"
                >
                  {t.share}
                </button>
              )}
            </div>
            <p className="text-sm text-nuit/60">{keep}</p>
          </div>
        )}
        {!working && (
          <div className={`space-y-4 ${ready ? "border-t border-nuit/10 pt-5" : ""}`}>
            {languages.length > 1 && (
              <fieldset>
                <legend className="text-sm text-nuit/60">{t.language}</legend>
                <div className="mt-2 flex gap-2">
                  {languages.map((l) => (
                    <label
                      key={l}
                      className={`cursor-pointer rounded-full border px-5 py-2 has-focus-visible:outline-2 ${l === lang ? "border-nuit bg-nuit text-white" : "border-nuit/15"}`}
                    >
                      <input type="radio" name="lang" value={l} checked={l === lang} onChange={() => setLang(l)} className="sr-only" />
                      {t.languages[l]}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <button
              type="button"
              onClick={make}
              disabled={pending}
              className={ready ? "rounded-full border border-nuit/15 px-6 py-3 font-medium disabled:opacity-60" : "btn btn-primary disabled:opacity-60"}
            >
              {video ? t.again : t.make}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
