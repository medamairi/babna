# Decisions log

Product decisions live in the specification (section 2). This file records engineering choices.

| Date | Decision | Why |
|---|---|---|
| 2026-11-29 | Next.js 16.4 App Router, Turbopack, Cache Components **off** | Edge caching is done by Cloudflare; OpenNext support for Cache Components is not needed yet |
| 2026-11-29 | Invitations live at `/<slug>`; `src/proxy.ts` rewrites to the internal `/i/<slug>` route | Short links as promised to customers, while site pages live under `/fr` and `/ar` |
| 2026-11-29 | Built-in i18n (typed JSON dictionaries) instead of next-intl | Fewer dependencies, follows the official Next 16 guide; revisit if pluralisation needs grow |
| 2026-11-29 | Two root layouts: `app/[locale]` (site) and `app/i` (invitations) | The invitation page ships no site chrome and sets its own `lang`/`dir` |
| 2026-11-29 | 3D door is procedural (no glTF) and dynamically imported after the tap | Keeps the invitation's first load free of Three.js; Prestige only; 2D SVG fallback |
| 2026-11-29 | Live updates: poll `/api/v/<slug>` every 10 s while visible | Free-tier friendly (no sockets), meets NF-05 |
| 2026-11-29 | Money stored as integer minor units (millimes for TND) | TND has 3 decimals; no floating point |
| 2026-11-29 | Order status changes only server-side; a DB trigger blocks hosts from changing status, plan or version | Hosts cannot self-publish without payment confirmation |

## M0 measurements (29 Nov 2026)

- Cloudflare Worker (OpenNext) bundle: **5.85 MiB raw, 1.25 MiB gzip**, under the 3 MiB free limit. CI fails above 2.8 MiB.
- Invitation page initial JavaScript: **~175 KiB gzip** (React + Next runtime + page). Under the 200 KiB ceiling (NF-01), above the 100 KiB goal: trimming is a M4/M7 task.
- Three.js is not in the invitation's initial JavaScript; it loads only when a Prestige guest taps "open" on a capable device.
