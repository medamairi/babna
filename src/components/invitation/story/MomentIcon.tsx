import type { Ceremony } from "@/lib/content/schemas";

/**
 * Fine line icons for each kind of moment, drawn in code (48x48, 1.2 stroke, palette colour).
 * Every path has pathLength=1 so CSS can draw it when it enters the screen (.inv-draw).
 */
const P = { pathLength: 1 } as const;

const ICONS: Record<Ceremony["kind"], React.ReactNode> = {
  // Henna: a branch with leaves.
  henna: (
    <>
      <path {...P} d="M10 40C18 30 26 20 38 8" />
      <path {...P} d="M18 30c-6 0-9-3-10-7 5-1 9 1 10 7Z" />
      <path {...P} d="M18 30c0-6 3-9 7-10 1 5-1 9-7 10Z" />
      <path {...P} d="M27 19c-6 0-9-3-10-7 5-1 9 1 10 7Z" />
      <path {...P} d="M27 19c0-6 3-9 7-10 1 5-1 9-7 10Z" />
      <circle {...P} cx="38" cy="8" r="1.6" />
    </>
  ),
  // Hammam: steam above a bowl.
  hammam: (
    <>
      <path {...P} d="M8 30h32c0 7-7 12-16 12S8 37 8 30Z" />
      <path {...P} d="M17 24c-3-3 3-5 0-9s3-6 0-9" />
      <path {...P} d="M24 24c-3-3 3-5 0-9s3-6 0-9" />
      <path {...P} d="M31 24c-3-3 3-5 0-9s3-6 0-9" />
    </>
  ),
  // Contract (kteb): a pen over a signed line.
  contract: (
    <>
      <path {...P} d="M8 40c6-5 9 2 14-2s6 1 10-1" />
      <path {...P} d="M28 30 40 10l4 3-12 20-5 2Z" />
      <path {...P} d="m37 15 4 3" />
    </>
  ),
  // Outia: a gift with a bow.
  outia: (
    <>
      <path {...P} d="M9 20h30v8H9Z" />
      <path {...P} d="M12 28h24v14H12Z" />
      <path {...P} d="M24 20v22" />
      <path {...P} d="M24 20c-4-6-11-7-11-2s7 2 11 2Zm0 0c4-6 11-7 11-2s-7 2-11 2Z" />
    </>
  ),
  // Wedding party: two linked rings.
  party: (
    <>
      <circle {...P} cx="19" cy="28" r="10" />
      <circle {...P} cx="29" cy="28" r="10" />
      <path {...P} d="m26 14 3-5 3 5-3 3Z" />
    </>
  ),
  // Sabeh: the morning sun.
  sabeh: (
    <>
      <path {...P} d="M8 34h32" />
      <path {...P} d="M14 34a10 10 0 0 1 20 0" />
      <path {...P} d="M24 14v-6M11 21l-4-4M37 21l4-4M6 30h-1M43 30h-1" />
    </>
  ),
  // Engagement: a ring with a stone.
  engagement: (
    <>
      <circle {...P} cx="24" cy="30" r="11" />
      <path {...P} d="m18 13 6-6 6 6-6 6Z" />
      <path {...P} d="M18 13h12" />
    </>
  ),
  // Birthday: a cake with a candle.
  birthday: (
    <>
      <path {...P} d="M10 26h28v16H10Z" />
      <path {...P} d="M10 32c4 3 6-3 9 0s5 3 9 0 6-3 10 0" />
      <path {...P} d="M24 26v-8" />
      <path {...P} d="M24 13c-2 2-2 4 0 5 2-1 2-3 0-5Z" />
    </>
  ),
  // Conference: a microphone.
  conference: (
    <>
      <path {...P} d="M19 10a5 5 0 0 1 10 0v12a5 5 0 0 1-10 0Z" />
      <path {...P} d="M14 21a10 10 0 0 0 20 0" />
      <path {...P} d="M24 31v9M18 40h12" />
    </>
  ),
  // Gala: two glasses touching.
  gala: (
    <>
      <path {...P} d="M12 8h9l-1 10a4 4 0 0 1-7 0Z" />
      <path {...P} d="M27 8h9l-1 10a4 4 0 0 1-7 0Z" />
      <path {...P} d="M16 22v16M32 22v16M12 38h8M28 38h8" />
      <path {...P} d="M24 6V3M20 7l-2-2M28 7l2-2" />
    </>
  ),
  // Anything else: a four-point star.
  custom: (
    <>
      <path {...P} d="M24 6c2 11 7 16 18 18-11 2-16 7-18 18-2-11-7-16-18-18 11-2 16-7 18-18Z" />
    </>
  ),
};

export function MomentIcon({ kind, className }: { kind: Ceremony["kind"]; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inv-draw ${className ?? ""}`}
    >
      {ICONS[kind] ?? ICONS.custom}
    </svg>
  );
}
