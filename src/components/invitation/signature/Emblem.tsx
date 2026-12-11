import type { SignatureStyle } from "@/lib/templates/types";
import s from "./signature.module.css";

type Kind = NonNullable<SignatureStyle["emblem"]>;

/**
 * A small gold line icon that names the theme at the top of the invitation (Dec 10 2026, after Far7a's pages, which
 * put a crown, a ring or a book above the text). Drawn as gold strokes that trace themselves in like the ornaments.
 */
export function Emblem({ kind }: { kind: Kind }) {
  return (
    <svg
      data-rv
      className={`${s.orn} ${s.emblem}`}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[kind]}
    </svg>
  );
}

const P = (d: string, k?: number) => <path key={k} pathLength={1} d={d} />;

const ICONS: Record<Kind, React.ReactNode> = {
  rose: (
    <>
      {P("M12 18c0 6 4 9 8 9s8-3 8-9c-2 2-5 3-8 3s-6-1-8-3z")}
      {P("M20 21c-2 0-3-1.5-3-3s1.5-3 3-3 3 1 3 2.5-1 2.5-2.5 2.5")}
      {P("M14 16c1-3 3.5-5 6-5s5 2 6 5")}
      {P("M20 27v8")}
      {P("M20 32c-3-1.5-5-1-6.5 1.5 2.5 1 4.5.5 6.5-1.5z")}
    </>
  ),
  rings: (
    <>
      {P("M16 15a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15z")}
      {P("M24 15a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15z")}
      {P("M16 8.5l2.2 2.6L16 13.6l-2.2-2.5z")}
    </>
  ),
  blossom: (
    <>
      {[0, 72, 144, 216, 288].map((r, i) => (
        <path
          key={i}
          pathLength={1}
          d="M20 19c-2.4-2.6-2.6-7 0-10 2.6 3 2.4 7.4 0 10z"
          transform={`rotate(${r} 20 20)`}
        />
      ))}
      <circle cx="20" cy="20" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  heart: P("M20 31c-6-4-10-8-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-4 8-10 12z"),
  star8: (
    <>
      {P("M12.5 12.5h15v15h-15z")}
      {P("M20 9.4 30.6 20 20 30.6 9.4 20z")}
      {P("M20 16.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z")}
    </>
  ),
  crown: (
    <>
      {P("M11 29l-2-13 6.5 5L20 11l4.5 10 6.5-5-2 13z")}
      {P("M11 32.5h18")}
      <circle cx="20" cy="9.6" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  key: (
    <>
      {P("M20 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11z")}
      {P("M20 17.5v16")}
      {P("M20 27.5h4.5M20 31.5h3.5")}
    </>
  ),
  cage: (
    <>
      {P("M11.5 32V20a8.5 8.5 0 0 1 17 0v12")}
      {P("M9 32.5h22")}
      {P("M16 32V13.6M20 32V11.5M24 32V13.6")}
      {P("M11.5 24h17")}
      {P("M20 11.5V8.5a1.8 1.8 0 1 1 1.8 1.8")}
    </>
  ),
  fish: (
    <>
      {P("M7.5 20c4.5-6.5 13.5-8 20.5 0-7 8-16 6.5-20.5 0z")}
      {P("M28 20l5-5v10z")}
      <circle cx="13" cy="19" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  moon: (
    <>
      {P("M23.5 9a11 11 0 1 0 0 22 9 9 0 1 1 0-22z")}
      {P("M29.5 12.5l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z")}
    </>
  ),
  door: (
    <>
      {P("M11.5 33V18.5a8.5 8.5 0 0 1 17 0V33z")}
      {P("M20 10v23")}
      {P("M9 33.5h22")}
      <circle cx="17.5" cy="23" r=".9" fill="currentColor" stroke="none" />
      <circle cx="22.5" cy="23" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  gem: (
    <>
      {P("M12.5 14h15l4.5 6-12 13L8 20z")}
      {P("M8 20h24")}
      {P("M16 14l-2 6 6 13 6-13-2-6")}
    </>
  ),
  book: (
    <>
      {P("M20 13c-3-2-7-3-11-2v18c4-1 8 0 11 2 3-2 7-3 11-2V11c-4-1-8 0-11 2z")}
      {P("M20 13v18")}
      {P(
        "M12.5 16.5c2-.4 3.8-.2 5 .5M12.5 20.5c2-.4 3.8-.2 5 .5M27.5 16.5c-2-.4-3.8-.2-5 .5M27.5 20.5c-2-.4-3.8-.2-5 .5",
      )}
    </>
  ),
};
