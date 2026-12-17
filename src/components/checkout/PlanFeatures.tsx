import type { PlanInfo } from "@/lib/payments/plans";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill } from "@/lib/site/url";

/** Feature list of a plan, from the plan data (no hard-coded copy per plan). */
export function PlanFeatures({
  plan,
  t,
  className = "",
}: {
  plan: PlanInfo;
  t: Dictionary["pricing"];
  className?: string;
}) {
  const f = t.features;
  const items = [
    plan.ceremonies === 1 ? fill(f.ceremonies, { n: 1 }) : fill(f.ceremoniesUnlimited, { n: plan.ceremonies }),
    plan.guests ? fill(f.guests, { n: plan.guests }) : f.guestsUnlimited,
    f.song,
    f.edits,
    plan.opening3d ? f.opening3d : f.opening2d,
    // every plan publishes in French and Arabic (the editor and the server do not limit languages by plan)
    f.languages,
    plan.gallery && f.gallery,
    plan.customSlug && f.customSlug,
    plan.removeFooter && f.removeFooter,
    f.card,
  ].filter(Boolean) as string[];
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
