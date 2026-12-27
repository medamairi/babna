"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Phones: the main button stays at the bottom of the screen once the hero's own button (`watch`) has scrolled away. */
export function StickyCta({ href, label, watch }: { href: string; label: string; watch: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  return (
    <Link
      href={href}
      data-show={show}
      // ends before the round WhatsApp button, which sits in the same corner on every page
      className="btn btn-primary invisible fixed start-4 end-[5.5rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 !min-h-14 translate-y-[200%] !text-base shadow-[0_10px_26px_rgb(0_0_0/0.28)] !transition-[transform,visibility] !duration-300 data-[show=true]:visible data-[show=true]:translate-y-0 md:!hidden print:hidden"
    >
      {label}
    </Link>
  );
}
