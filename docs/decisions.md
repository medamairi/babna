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
| 2026-11-30 | Editor works without an account: the draft lives in `localStorage` (`babna:draft`), and is imported into the account after sign-in | Nobody has to sign up before seeing their invitation; matches the "try first" spec flow |
| 2026-11-30 | Sign-in by email code (Supabase OTP) and Google; no passwords | Free, fewer support issues, works on any phone |
| 2026-11-30 | Favourites keyed by `template_code`, invitations store `template_code` too | The catalogue lives in code; codes are stable, ids are not |
| 2026-11-30 | Without Supabase keys the app runs in browser-only mode (editor and favourites in `localStorage`, account pages show a notice) | Lets us build and demo before the Supabase projects exist |
| 2026-11-30 | Editor preview renders the real `InvitationView` with a `preview` flag (no polling, opening skipped, "Brouillon" watermark) | What the host sees is exactly what guests will see |
| 2026-12-01 | Template library v4 (28 light templates, 4 groups, 12 launch) is generated from the design files in `design/template-library-v4/_generator` by `scripts/gen-templates.mjs` (catalogue + scenes) and `scripts/gen-template-seed.mjs` (database seed) | One source for the designs, the app and the database; no hand-copied palettes |
| 2026-12-01 | Scene motion is CSS inside each SVG (entrances use `transform`, endless motion uses `translate`/`scale`/`opacity`), wrapped in `prefers-reduced-motion: no-preference` | Animates as a plain `<img>`: no JavaScript, no animation library on the invitation's first load |
| 2026-12-01 | Retired v2 template codes map to their closest v4 template (`src/lib/templates/legacy.ts`); the seed hides old rows and moves invitations and favourites | Old drafts, links and favourites keep working |
| 2026-12-01 | Conference event type (`eventType: "conference"`, ceremony kinds `conference` and `gala`) with agenda, speakers, organiser, logo and an optional external registration link; it powers templates C1-C5 | Mohamed wants pro events covered; competitors are wedding-only |
| 2026-12-01 | Conference logos are re-encoded in the browser (max 360 px WebP) and stored in the content as a data URL; only https URLs or PNG/WebP/JPEG data URLs are accepted (no SVG) | Works before Supabase Storage exists and stays small; SVG excluded for safety. Move to Storage with the media work |
| 2026-12-01 | Orders are priced, confirmed and published only inside Postgres `security definer` functions (`create_order`, `submit_payment_proof`, `admin_confirm_order`, `admin_reject_order`) | One place enforces "only an admin marks paid" and makes publish atomic; hosts cannot bypass it through the API |
| 2026-12-01 | Launch offer stored in `app_settings` (`launch_offer`: plan, priceOf, limit) | Configuration, not code; admins can stop it without a deploy |
| 2026-12-01 | Payment proofs in a private Supabase Storage bucket (`payment-proofs`), uploaded by the server after a byte-level type check, viewed by admins through 10-minute signed URLs | R2 not set up yet (spec fallback); free 1 GB is plenty for screenshots |
| 2026-12-01 | Printable card drawn on a `<canvas>` in the browser (template palette and fonts, QR via `qrcode`), PNG from the canvas, A5 PDF via `pdf-lib` loaded on click | Instead of Satori + resvg on the Worker: keeps the 3 MiB Worker bundle free, one renderer for preview, PNG and PDF, correct Arabic shaping by the browser |
| 2026-12-01 | SQL behaviour tested with PGlite (in-memory Postgres) in Vitest (`tests/sql`) | Payment rules run on every CI build without a Supabase project or Docker |
| 2026-12-01 | 3D door v2: transparent canvas, so the doorway shows the page's own template scene; camera framed like the 2D door, then walks through; light veil and gold dust (confetti for parties); still Prestige only and loaded after the tap | Stepping through hands over to the open invitation with no cut; procedural geometry, no model or texture download |
| 2026-12-01 | HQ illustrations (Gemini renders) live in `public/templates-hq/<CODE>/palette-<n>.webp` (1170x2532, WebP q78), imported with `node scripts/import-hq.mjs <folder>` (sharp, attention crop); the generator lists them in each template's `hq` field and the invitation shows them with a slow CSS drift plus the scene's `fx-n.svg` sparkles. Without an HQ image the animated SVG scene stays | Richer backgrounds without slowing the first load (one image, CSS only); sharp is a free dev-only dependency |
| 2026-12-03 | Opening library (`src/lib/openings.ts`, `src/scenes/openings/`): 9 openings, each a client component with its own CSS Module, loaded through `next/dynamic` so a page only ships the opening it uses; the cover is server-rendered. The host's choice is `content.opening` (absent = template default), so it needs no database change and publishes like any other edit. Demo links accept `?opening=` | Diversifies the openings without adding a library or a migration; every opening is CSS/SVG on the palette variables, honours reduced motion and has a skip link |
| 2026-12-03 | Tailwind's Turbopack loader runs on `globals.css` only (was `*.css`) | The `*.css` rule turned `*.module.css` files into global CSS, so CSS Modules did not work |
| 2026-12-02 | HQ illustrations for the 12 launch templates (W1-W4, J1, J2, J7, P1, P2, C1-C3, 3 palettes each) are drawn by code: layered SVG from `design/hq-illustrations/_generator` rendered to PNG in headless Chromium, then imported as WebP | Gemini is no longer available; 100% free, reproducible, every palette from the catalogue, and the calm middle zone (25-85% height) is kept for the door and card |

## M0 measurements (29 Nov 2026)

- Cloudflare Worker (OpenNext) bundle: **5.85 MiB raw, 1.25 MiB gzip**, under the 3 MiB free limit. CI fails above 2.8 MiB.
- Invitation page initial JavaScript: **~175 KiB gzip** (React + Next runtime + page). Under the 200 KiB ceiling (NF-01), above the 100 KiB goal: trimming is a M4/M7 task.
- Three.js is not in the invitation's initial JavaScript; it loads only when a Prestige guest taps "open" on a capable device.

## Invitation page layout "Cinéma" (2026-12-03)

Mohamed found the guest page old-fashioned and disliked the framed white cards. Three directions were mocked up (Éditorial, Cinéma, Arche, see project files `design/invitation-layouts-v1/`); he chose Cinéma with A's circled calendar and C's floating confirm bar. One layout serves every template: the template illustration stays on screen (sticky stage) and zooms slowly with the scroll, each section is a full-screen scene with large type, no boxed cards. Motion is plain JS (`StoryMotion`, IntersectionObserver + one rAF scroll handler, no library), and everything is visible without JS or with reduced motion. RSVP "Je confirme" opens WhatsApp to the host with a prefilled message (free wa.me), same as the Mabrouk box, until online RSVP exists.
