"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";

export interface CarouselItem {
  code: string;
  slug: string;
  name: string;
  collection: string;
  opening?: string;
  light: string;
  front: string;
  back: string;
  /** The first picture is the opened invitation (templates whose closed opening says little). */
  frontIsOpen: boolean;
  /** The free paper card of this template. */
  card: string;
}

type View = "closed" | "open" | "card";

export interface CarouselLabels {
  title: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  preview: string;
  choose: string;
  goTo: string;
  closed: string;
  open: string;
  card: string;
  cardNote: string;
  demo: string;
  close: string;
}

const EVERY = 5000;
/** Cards drawn around the centre; one more on each side is loaded, invisible, ready to slide in. */
const VISIBLE = 2;

/** The best templates one by one: swipe, arrows, dots or slow autoplay. A tap opens a preview, never the editor. */
export function TemplateCarousel({ locale, items, labels }: { locale: Locale; items: CarouselItem[]; labels: CarouselLabels }) {
  const n = items.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hold, setHold] = useState(false);
  const [previewed, setPreviewed] = useState<CarouselItem | null>(null);
  const [view, setView] = useState<View>("closed");
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const dir = locale === "ar" ? -1 : 1;

  const go = (step: number) => setIndex((i) => (i + step + n) % n);

  // Moves by itself only on screen, and never for visitors who asked their phone for less motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setHold(!e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current!);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the setting is only readable after mount
    setPlaying(true);
    return () => io.disconnect();
  }, []);

  const [hover, setHover] = useState(false);
  const moving = playing && !hold && !hover && !previewed;
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % n);
    }, EVERY);
    return () => clearInterval(timer);
  }, [moving, n, index]);

  const openPreview = (item: CarouselItem) => {
    setPreviewed(item);
    setView(item.frontIsOpen ? "open" : "closed");
    dialog.current?.showModal();
  };

  const current = items[index];
  const round = "grid size-11 shrink-0 place-items-center rounded-full border border-nuit/15 bg-surface hover:border-bleu";
  const demoHref = (item: CarouselItem) => `/demo-${item.slug}?lang=${locale}`;
  const createHref = (item: CarouselItem) => `/${locale}/creer?modele=${item.code}`;

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label={labels.title}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHover(true)}
      onBlur={() => setHover(false)}
    >
      <div
        className="relative mx-auto -mb-8 h-[calc(min(64vw,18rem)*4/3+5rem)] touch-pan-y overflow-hidden select-none"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const from = start.current;
          start.current = null;
          if (!from) return;
          const dx = e.clientX - from.x;
          if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(e.clientY - from.y)) return;
          swiped.current = true;
          go(dx * dir < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (start.current = null)}
      >
        {items.map((item, i) => {
          let d = (i - index + n) % n;
          if (d > n / 2) d -= n;
          const far = Math.abs(d);
          if (far > VISIBLE + 1) return null;
          const centre = d === 0;
          return (
            <button
              key={item.code}
              type="button"
              aria-hidden={!centre}
              tabIndex={centre ? 0 : -1}
              aria-label={`${labels.preview} : ${item.name}`}
              onClick={() => {
                if (swiped.current) return void (swiped.current = false);
                if (centre) openPreview(item);
                else setIndex(i);
              }}
              className="absolute top-3 left-1/2 aspect-[3/4] w-[min(64vw,18rem)] overflow-hidden rounded-[1.6rem] shadow-[var(--shadow-lift)] ring-1 ring-nuit/10 transition-[transform,opacity] duration-500 ease-out"
              style={{
                background: item.light,
                zIndex: 10 - far,
                opacity: far > VISIBLE ? 0 : centre ? 1 : 0.85,
                transform: `translateX(calc(-50% + ${d * dir * 84}%)) translateY(${far * 1.6}%) rotate(${d * dir * 4}deg) scale(${1 - far * 0.13})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static 600x800 thumbnail */}
              <img src={item.front} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
            </button>
          );
        })}
      </div>

      <div className="relative mx-auto flex max-w-md items-center justify-between gap-3 px-4">
        <button type="button" onClick={() => go(-1)} aria-label={labels.previous} className={round}>
          <Chevron flip={dir === 1} />
        </button>
        <p className="min-w-0 text-center" aria-live={moving ? "off" : "polite"}>
          <span className="block truncate font-display text-xl font-semibold">{current.name}</span>
          <span className="block truncate text-sm text-nuit/65">{current.collection}</span>
        </p>
        <button type="button" onClick={() => go(1)} aria-label={labels.next} className={round}>
          <Chevron flip={dir === -1} />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-3 px-4">
        <button type="button" onClick={() => openPreview(current)} className="btn btn-quiet">
          {labels.preview}
        </button>
        <Link href={createHref(current)} prefetch={false} className="btn btn-primary">
          {labels.choose}
        </Link>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <div className="flex">
          {items.map((item, i) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${labels.goTo} ${item.name}`}
              aria-current={i === index}
              className="group grid size-6 place-items-center"
            >
              <span
                className={`h-2 rounded-full transition-all ${i === index ? "w-5 bg-bleu" : "w-2 bg-nuit/25 group-hover:bg-nuit/50"}`}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          className="grid size-11 place-items-center rounded-full text-nuit/70 hover:text-bleu"
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
          </svg>
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label={previewed?.name}
        onClose={() => setPreviewed(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-[94dvh] w-[min(92vw,24rem)] overflow-y-auto overscroll-contain rounded-[1.75rem] bg-surface text-nuit shadow-[var(--shadow-lift)] backdrop:bg-black/60"
      >
        {previewed && (
          <div className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0">
                <span className="block truncate font-display text-lg font-semibold">{previewed.name}</span>
                <span className="block truncate text-sm text-nuit/65">
                  {[previewed.collection, previewed.opening].filter(Boolean).join(" · ")}
                </span>
              </p>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                aria-label={labels.close}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-ecume"
              >
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div
              className="relative mx-auto mt-3 aspect-[3/4] w-[min(100%,calc((94dvh-19.5rem)*3/4))] overflow-hidden rounded-2xl"
              style={{ background: previewed.light }}
            >
              {(
                [
                  [previewed.frontIsOpen ? "open" : "closed", previewed.front],
                  [previewed.frontIsOpen ? "closed" : "open", previewed.back],
                  ["card", previewed.card],
                ] as const
              ).map(([key, src]) => (
                // eslint-disable-next-line @next/next/no-img-element -- static thumbnail
                <img
                  key={src}
                  src={src}
                  alt=""
                  className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
                    key === "card" ? "bg-ecume object-contain p-3 drop-shadow-lg" : "object-cover"
                  } ${view === key ? "" : "opacity-0"}`}
                />
              ))}
            </div>
            <div className="mx-auto mt-3 flex w-fit rounded-full bg-ecume p-1 text-sm font-medium">
              {(["closed", "open", "card"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`min-h-9 rounded-full px-4 ${view === v ? "bg-surface shadow-sm" : "text-nuit/70"}`}
                >
                  {labels[v]}
                </button>
              ))}
            </div>
            <p className={`mt-2 text-center text-sm text-nuit/70 ${view === "card" ? "" : "invisible"}`}>{labels.cardNote}</p>
            <div className="mt-3 grid gap-2">
              <a href={demoHref(previewed)} className="btn btn-quiet">
                {labels.demo}
              </a>
              <Link href={createHref(previewed)} prefetch={false} className="btn btn-primary">
                {labels.choose}
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

function Chevron({ flip }: { flip: boolean }) {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={flip ? "-scale-x-100" : ""}
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
