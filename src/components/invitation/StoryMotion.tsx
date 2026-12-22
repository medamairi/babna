"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Scroll motion of the invitation page ("Cinéma" layout), in plain JS (no library, ~1 kB):
 * - the illustration stage slowly zooms and a light veil rises as the guest scrolls;
 * - elements marked `data-rv` get `data-in` when they enter the screen: those of the first screen (in a header) fade
 *   in, the rest neither hides nor moves, only its drawings trace (no empty page and no shaking on a flick);
 * - words of `[data-words]` light up one by one with the scroll;
 * - the floating action dock appears after the first screen.
 * Without JS or with reduced motion everything is simply visible.
 */
export function StoryMotion({
  children,
  className,
  idle = false,
}: {
  children: ReactNode;
  className?: string;
  /** Mark sections far from the screen data-idle (the live invitation page, which scrolls the window). */
  idle?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    el.dataset.motion = "on";

    // The editor preview scrolls inside its phone frame; the live page scrolls the window.
    const scroller = scrollParent(el);
    const viewportH = () => (scroller ? scroller.clientHeight : window.innerHeight);
    const scrollTop = () => (scroller ? scroller.scrollTop : window.scrollY);
    const scrollMax = () =>
      Math.max(1, (scroller ? scroller.scrollHeight : document.documentElement.scrollHeight) - viewportH());

    const reveal: IntersectionObserverCallback = (entries, observer) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).dataset.in = "";
          observer.unobserve(e.target);
        }
      });
    const io = new IntersectionObserver(reveal, { root: scroller, threshold: 0.2 });
    // the first screen fades in as a whole, with the part of it that a small phone shows only after scrolling
    const ioFirst = new IntersectionObserver(reveal, { root: scroller, rootMargin: "0px 0px 100% 0px" });
    const stage = el.querySelector<HTMLElement>("[data-stage]");
    const veil = el.querySelector<HTMLElement>("[data-veil]");
    let dock: HTMLElement | null = null;
    let lines: { p: HTMLElement; words: HTMLElement[] }[] = [];
    // The story mounts after the opening gate: (re)scan when content appears.
    const scan = () => {
      el.querySelectorAll<HTMLElement>("[data-rv]:not([data-in])").forEach((n) =>
        (n.closest("header") ? ioFirst : io).observe(n),
      );
      dock = el.querySelector<HTMLElement>("[data-dock]");
      lines = [...el.querySelectorAll<HTMLElement>("[data-words]")].map((p) => ({
        p,
        words: [...p.querySelectorAll<HTMLElement>("[data-w]")],
      }));
    };
    scan();
    const mo = new MutationObserver(() => {
      scan();
      onScroll();
    });
    mo.observe(el, { childList: true, subtree: true });

    let frame = 0;
    const update = () => {
      frame = 0;
      const y = scrollTop();
      const h = viewportH();
      const progress = Math.min(1, y / scrollMax());
      if (stage) stage.style.transform = `scale(${1 + progress * 0.3}) translate3d(0, ${-progress * 5}%, 0)`;
      if (veil) veil.style.opacity = String(Math.min(0.55, (y / h) * 0.7));
      if (dock) dock.toggleAttribute("data-show", y > h * 0.9);
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      for (const { p, words } of lines) {
        const r = p.getBoundingClientRect();
        const t = Math.min(1, Math.max(0, (h * 0.85 - (r.top - top)) / (r.height + h * 0.3)));
        const lit = Math.round(t * words.length);
        words.forEach((w, i) => w.toggleAttribute("data-lit", i < lit));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      io.disconnect();
      ioFirst.disconnect();
      mo.disconnect();
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Sections more than a screen and a half away from the visible part are marked data-idle: the page's CSS stops painting and
  // animating them, so a phone keeps only the layers near the screen in memory (iPhone crashes, Dec 19 2026).
  useEffect(() => {
    const el = root.current;
    if (!idle || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => (e.target as HTMLElement).toggleAttribute("data-idle", !e.isIntersecting)),
      { rootMargin: "150% 0px" },
    );
    const watch = () => [...el.children].forEach((n) => io.observe(n));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(el, { childList: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [idle]);

  // Safari fetches a lazy picture only once it is about to show: on a flick the couple's print was a blank paper and
  // the flowers popped in. The first load stays light, then the rest is fetched while the guest opens the invitation.
  useEffect(() => {
    const el = root.current;
    if (!idle || !el) return;
    let timer = 0;
    const warm = () => {
      timer = window.setTimeout(() => {
        el.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = "eager"));
      }, 1200);
    };
    if (document.readyState === "complete") warm();
    else window.addEventListener("load", warm, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", warm);
    };
  }, [idle]);

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n;
  }
  return null;
}
