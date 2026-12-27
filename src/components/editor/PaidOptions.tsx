"use client";

import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatTnd } from "@/lib/payments/order-state";
import { addonPrice, quote, type AddonKey } from "@/lib/payments/plans";
import { checkSlug, slugify } from "@/lib/slug";

interface Props {
  locale: Locale;
  t: Dictionary["editor"]["paid"];
  tPricing: Dictionary["pricing"];
  /** Site address shown before the link ("babna.tn"). */
  host: string;
  /** Wanted link; undefined = the free automatic one. */
  link: string | undefined;
  /** First idea for the link, from the names. */
  suggestion: string;
  onLink: (link: string | undefined) => void;
  /** The film of the opening is wanted. */
  video: boolean;
  onVideo: (video: boolean) => void;
  /** Options already paid, and the invitation's address. */
  owned: AddonKey[];
  ownLink?: string;
  live: boolean;
  /** Checkout of this invitation, once it is in the account. */
  checkoutHref?: string;
}

/** The paid options in the editor: the host sees them, and their price, before the order. Checkout charges them. */
export function PaidOptions({
  locale,
  t,
  tPricing,
  host,
  link,
  suggestion,
  onLink,
  video,
  onVideo,
  owned,
  ownLink,
  live,
  checkoutHref,
}: Props) {
  const money = (m: number) => formatTnd(m, locale);
  const ownsLink = owned.includes("custom_link");
  const on = !ownsLink && link !== undefined;
  const valid = on && checkSlug(link).ok;
  const ownsVideo = owned.includes("opening_video");
  const videoOn = !ownsVideo && video;
  const chosen: AddonKey[] = [...(on ? (["custom_link"] as const) : []), ...(videoOn ? (["opening_video"] as const) : [])];
  return (
    // min-w-0: a fieldset is otherwise as wide as its longest line, wider than a phone
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm font-medium">{t.title}</legend>
      <p className="!mt-1 text-xs text-nuit/60">{t.text}</p>
      <div className={`rounded-2xl border-2 bg-surface ${on || ownsLink ? "border-bleu" : "border-nuit/10"}`}>
        <label className="flex cursor-pointer items-start gap-3 p-4 text-sm">
          <input
            type="checkbox"
            checked={on || ownsLink}
            disabled={ownsLink}
            onChange={(e) => onLink(e.target.checked ? suggestion : undefined)}
            className="mt-0.5 size-5 shrink-0 accent-bleu"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{tPricing.addons.custom_link.name}</span>
            <span className="block text-nuit/70">{tPricing.addons.custom_link.text}</span>
            {ownsLink && (
              <bdi dir="ltr" className="mt-1 block truncate font-medium">
                {host}/{ownLink}
              </bdi>
            )}
          </span>
          <span className="shrink-0 font-semibold">{ownsLink ? t.owned : `+${money(addonPrice("custom_link"))}`}</span>
        </label>
        {on && (
          <div className="border-t border-nuit/10 p-4">
            <label htmlFor="wanted-link" className="text-sm font-medium">
              {t.linkLabel}
            </label>
            <div dir="ltr" className="mt-1 flex items-center rounded-xl border border-nuit/15 ps-3 focus-within:border-bleu">
              <span className="max-w-[45%] shrink-0 truncate text-sm text-nuit/60">{host}/</span>
              <input
                id="wanted-link"
                value={link}
                onChange={(e) => onLink(e.target.value.toLowerCase().replace(/[\s_]+/g, "-"))}
                onBlur={() => onLink(slugify(link))}
                maxLength={40}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="wanted-link-state"
                className="min-w-0 flex-1 bg-transparent py-2.5 pe-3 font-medium !outline-none"
              />
            </div>
            <p id="wanted-link-state" role="status" className={`mt-2 text-xs ${valid ? "text-nuit/60" : "text-red-700"}`}>
              {valid ? t.linkLater : t.linkInvalid}
            </p>
          </div>
        )}
      </div>
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-surface p-4 text-sm ${videoOn || ownsVideo ? "border-bleu" : "border-nuit/10"}`}
      >
        <input
          type="checkbox"
          checked={videoOn || ownsVideo}
          disabled={ownsVideo}
          onChange={(e) => onVideo(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-bleu"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{tPricing.addons.opening_video.name}</span>
          <span className="block text-nuit/70">{tPricing.addons.opening_video.text}</span>
        </span>
        <span className="shrink-0 font-semibold">{ownsVideo ? t.owned : `+${money(addonPrice("opening_video"))}`}</span>
      </label>
      {(!live || chosen.length > 0) && (
        <p className="flex justify-between gap-4 text-sm font-semibold">
          <span>{t.total}</span>
          <span data-total>{money(quote({ addons: chosen, live }).total)}</span>
        </p>
      )}
      {live && chosen.length > 0 && checkoutHref && (
        <Link href={checkoutHref} className="btn btn-primary !min-h-10 !py-2 text-sm">
          {t.order}
        </Link>
      )}
    </fieldset>
  );
}
