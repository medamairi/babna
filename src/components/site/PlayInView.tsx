"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A list whose looping demos (CSS, under `data-play`) run only while it is on screen. */
export function PlayInView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-play", e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ol ref={ref} className={className}>
      {children}
    </ol>
  );
}
