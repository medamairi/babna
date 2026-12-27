import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PLAN } from "@/lib/payments/plans";
import { fill } from "@/lib/site/url";

/** What every invitation includes, whatever the template. Only list what is built. */
export function PlanFeatures({ t, className = "" }: { t: Dictionary["pricing"]; className?: string }) {
  const f = t.features;
  const items = [
    f.templates,
    f.opening,
    fill(f.ceremonies, { n: PLAN.ceremonies }),
    f.languages,
    f.photos,
    f.song,
    f.rsvp,
    f.edits,
    f.removeFooter,
    f.card,
  ];
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {items.map((i) => (
        <li key={i} className="flex gap-2.5">
          <svg
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-lagune"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}
