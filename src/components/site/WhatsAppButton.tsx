import type { Locale } from "@/lib/i18n/config";

/**
 * Round WhatsApp button on every page of the site (not on guests' invitations). It goes through /api/contact because
 * Babna's number is a server setting, unknown when the static pages are built.
 */
export function WhatsAppButton({ locale, label }: { locale: Locale; label: string }) {
  return (
    <a
      href={`/api/contact?lang=${locale}`}
      target="_blank"
      rel="noopener nofollow"
      aria-label={label}
      title={label}
      className="fixed end-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full bg-[#128c4b] text-white shadow-[0_10px_26px_rgb(0_0_0/0.28)] transition-transform hover:scale-105 print:hidden"
    >
      <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M3.5 20.5l1.3-4.4A8.6 8.6 0 1 1 8 19.3z" />
        <path
          d="M9.2 7.8c.3 0 .5.1.6.4l.7 1.6c.1.2 0 .5-.1.6l-.6.8c.7 1.3 1.6 2.2 3 2.9l.8-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.3.3.6-.2 1.2-1.2 1.9-2.3 1.8-3.3-.4-6-3.1-6.4-6.3-.1-1.2.6-2.2 1.8-2.4z"
          fill="currentColor"
          stroke="none"
        />
      </svg>
    </a>
  );
}
