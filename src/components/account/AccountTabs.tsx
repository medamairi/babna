"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Pill tabs of the customer space; the current page is highlighted and announced. */
export function AccountTabs({ tabs, label }: { tabs: { href: string; label: string }[]; label: string }) {
  const path = usePathname();
  // Longest matching prefix wins, so /compte only matches the invitations tab when nothing else does.
  const active = [...tabs]
    .sort((a, b) => b.href.length - a.href.length)
    .find((t) => path === t.href || path.startsWith(`${t.href}/`))?.href;
  return (
    <nav aria-label={label} className="no-scrollbar mt-6 overflow-x-auto">
      <ul className="glass inline-flex gap-1 rounded-full p-1.5">
        {tabs.map((tab) => {
          const on = tab.href === active;
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-full px-4 text-sm font-medium transition-colors ${on ? "bg-nuit text-on-accent" : "hover:bg-surface"}`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
