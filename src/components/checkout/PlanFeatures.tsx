import type { PlanInfo } from "@/lib/payments/plans";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill } from "@/lib/site/url";

/** Feature list of a plan, from the plan data (no hard-coded copy per plan). */
export function PlanFeatures({ plan, t, className = "" }: { plan: PlanInfo; t: Dictionary["pricing"]; className?: string }) {
  const f = t.features;
  const items = [
    plan.ceremonies === 1 ? fill(f.ceremonies, { n: 1 }) : fill(f.ceremoniesUnlimited, { n: plan.ceremonies }),
    plan.guests ? fill(f.guests, { n: plan.guests }) : f.guestsUnlimited,
    f.song,
    f.edits,
    plan.opening3d ? f.opening3d : f.opening2d,
    plan.gallery && f.gallery,
    plan.gallery && f.languages,
    plan.customSlug && f.customSlug,
    plan.removeFooter && f.removeFooter,
    f.card,
  ].filter(Boolean) as string[];
  return (
    <ul className={`space-y-1.5 ${className}`}>
      {items.map((i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lagune" />
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}
