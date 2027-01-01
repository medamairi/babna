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
| 2026-12-03 | Online RSVP: guests answer through the `submitRsvp` server action (service role, live invitations with the RSVP section on), behind a honeypot, a rate limit of 10 new replies per hour per phone and invitation (keyed HMAC of the IP, never the raw IP), the plan's guest cap (seats of "yes" replies) and Cloudflare Turnstile when `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are set (script loaded on the first touch of the form). The guest can change their answer from the same phone with an HMAC edit key kept in `localStorage`, so no column or account is needed. Host dashboard at `/compte/invitations/[id]/reponses`; CSV export (UTF-8 BOM, semicolons, Western digits, formulas neutralised) for Premium and Prestige as on the pricing page. WhatsApp stays as a secondary link | Free, no new service, guests stay anonymous, and the existing `rsvps` table and RLS are reused (one migration: text ceremony ids and `updated_at`) |

## M0 measurements (29 Nov 2026)

- Cloudflare Worker (OpenNext) bundle: **5.85 MiB raw, 1.25 MiB gzip**, under the 3 MiB free limit. CI fails above 2.8 MiB.
- Invitation page initial JavaScript: **~175 KiB gzip** (React + Next runtime + page). Under the 200 KiB ceiling (NF-01), above the 100 KiB goal: trimming is a M4/M7 task.
- Three.js is not in the invitation's initial JavaScript; it loads only when a Prestige guest taps "open" on a capable device.

## Invitation page layout "Cinéma" (2026-12-03)

Mohamed found the guest page old-fashioned and disliked the framed white cards. Three directions were mocked up (Éditorial, Cinéma, Arche, see project files `design/invitation-layouts-v1/`); he chose Cinéma with A's circled calendar and C's floating confirm bar. One layout serves every template: the template illustration stays on screen (sticky stage) and zooms slowly with the scroll, each section is a full-screen scene with large type, no boxed cards. Motion is plain JS (`StoryMotion`, IntersectionObserver + one rAF scroll handler, no library), and everything is visible without JS or with reduced motion. RSVP "Je confirme" opens WhatsApp to the host with a prefilled message (free wa.me), same as the Mabrouk box, until online RSVP exists.

## HQ renders and the cinematic entrance (2026-12-05)

Mohamed asked for "very HQ" images and 3D, then approved the cinematic entrance on Arche ivoire (the camera glides to the door, the doors open, the camera flies through the arch into warm light and the invitation starts).

| Date | Decision | Why |
|---|---|---|
| 2026-12-05 | Template backgrounds are 3D scenes rendered with Blender Cycles (`scripts/blender/backgrounds.py`, Blender as the free `bpy` Python module), one scene per launch template and the palette colours read from the catalogue; they replace the code-drawn SVG renders in `public/templates-hq/` | Real light, depth of field, glass and soft shadows; still 100% free and reproducible from the repo |
| 2026-12-05 | Every launch template has its own 3D entrance (`scripts/blender/entrance.py`): carved studded doors for weddings, painted doors for engagements, a lacquered door with balloons for parties, a glass portal for conferences. All light is baked into WebP textures and drawn unlit in Three.js (`DoorSceneBaked`); leaves are single cards drawn double-sided; files ~1 MB in `public/models/entrance/<CODE>-<n>.glb` with a cover still rendered at the same light | Looks like a film render at 60 fps on phones; one camera script (`src/scenes/door-3d/cinematic.ts`) for every template |
| 2026-12-05 | The HQ door is used whenever the opening is "door", and Prestige invitations get the cinematic entrance in place of the template's default opening (a host who picked another opening keeps it). Without 3D (other plans, weak phones, reduced motion) the door still fades onto the page | Prestige keeps its 3D promise on every template; other plans keep their light CSS openings |
| 2026-12-05 | Long renders (36 backgrounds + 36 entrances) run on GitHub Actions (`render-hq.yml`, started by changing `scripts/blender/render-request.json`), which commits the files back to the branch | Mohamed's choice for long runs; 12 templates render in parallel |
| 2026-12-05 | No Draco/meshopt compression for now: the `bpy` wheel has no Draco encoder and new npm dependencies were not added; size is kept down in Blender (card leaves, fewer vertices, no normals) | Each entrance stays around 1 MB, downloaded only after the tap |

## Varied entrances and a straight first frame (2026-12-06)

- Mohamed asked for more variety than a door on every template, and for the door not to look tilted at the start.
- Four entrance kinds, built by `scripts/blender/entrance.py` and animated from node names by `DoorSceneBaked`:
  - **door** (W2, W4, J7): leaves swing open, the camera flies through.
  - **sliding** (C1-C3): glass leaves slide into the wall.
  - **curtain** (P1, P2): velvet curtains gather to the sides.
  - **envelope** (W1, W3, J1, J2): the flap folds back, the card rises, turns to portrait and fills the screen (`envelopePose` in `cinematic.ts`).
- The kind is listed in `ENTRANCE_KIND` (`src/lib/entrances.ts`) and mirrored in `KIND` in the Blender script.
- A host who picks the matching opening gets the HQ version on any plan: door for door and sliding, envelope for envelope, veil for the curtain. Prestige still gets it in place of the template's own opening.
- The first frame is shot by a level, face-on camera at the door's height (no tilt, no roll), so verticals stay straight.

## Real photos in the launch templates (2026-12-07)

- Mohamed asked for real photos instead of drawn backgrounds. Each launch template now has one photo per palette in `public/templates-hq/<CODE>/palette-<n>.webp` (1170×2532), lightly washed (white, ivory or cool white) so text stays readable and the light-palette rule holds.
- Source: Wikimedia Commons "Quality images", free licences only (CC0, public domain, CC BY, CC BY-SA). Pexels had paused API keys, Unsplash and StockSnap block scripted downloads, and Openverse throttles anonymous searches for hours.
- `scripts/photos/fetch.mjs` finds candidates (`mode: "candidates"`, into the git-ignored `design/photo-candidates/`) and imports the picks (`mode: "final"`) from `scripts/photos/request.json`. It writes `public/templates-hq/credits.json`.
- CC BY and CC BY-SA need attribution: `/[locale]/credits` lists author, licence and source for every photo and is linked from the site footer. The graded images of CC BY-SA photos stay under CC BY-SA.
- No religious buildings and no recognisable people in the picks.

## Phone memory budget for invitation pages (2026-12-19)

- Souffle les bougies crashed Safari on an iPhone ("A problem repeatedly occurred"): the tab ran out of memory. Every Signature page kept its whole invitation (about 6000 px of sections, flowers, sparkles and endless animations) composited under the closed opening card, so the cover alone needed about 300-400 MB of layers at 3x.
- While a full-screen opening card is closed, the page under it is `visibility: hidden` and its animations are paused (`.under[data-asleep]` in `SignatureGate`). It shows again the moment the opening starts.
- On the live page `StoryMotion idle` marks sections more than a screen away `data-idle`: their decoration (`aria-hidden` and `alt=""` images) is hidden and their animations paused. Text stays, for screen readers; print shows everything.
- Gold confetti: one dot in four twinkles (each twinkling dot is its own layer).
- `node scripts/perf/iphone-memory.mjs [base-url] demo-<slug> ...` estimates the layers' memory on an emulated iPhone 13. Run it on new templates; keep the cover under about 180 MB on that scale. On Dec 19 the 29 measured demos went from 9.0 GB to 3.5 GB in total on the cover (-61%) and -36% after scrolling.

## Order chat for payment proofs (2026-12-19)

- Mohamed asked for the payment proof to be sent in a chat on the order, not by WhatsApp. Each order has one conversation (`order_messages`): the customer sends the screenshot and questions there, Babna answers from the admin page, and the site adds a line when the order is created, confirmed, refused or cancelled (trigger `orders_chat_event`).
- A file sent in the chat while the order waits for payment is the payment proof: the server uploads it to the private `payment-proofs` bucket and calls `submit_payment_proof`, as the old proof form did. Files are accepted only then.
- Nobody inserts into `order_messages` directly: `post_order_message` checks the order belongs to the caller (or that the caller is an admin). `orders.customer_seen_at` marks Babna's messages as read, for the "Nouveau message" badge.
- WhatsApp and Messenger stay as options: contact buttons for customers (`ADMIN_WHATSAPP`, `CONTACT_MESSENGER`) and, in the admin card, a WhatsApp button whose text matches the order (live link once paid, reason once refused). `ADMIN_ALERT_EMAIL` gets an email for each proof or message once emails are set up.

## Production on babna.tn (2026-12-22)

- Staging and production are two Workers built from the same repository: `babna` from `main` (babna-dev) and `babna-prod` from a `production` branch (babna-prod), through a wrangler environment `prod`. `NEXT_PUBLIC_*` values are baked in at build time, so production needs its own build, not just other runtime variables.
- Releases are explicit: the "Release to production" workflow moves `production` forward to `main`, so a merge never reaches customers by accident. Rollback is Cloudflare's version rollback.
- babna.tn's DNS moved to Cloudflare's free plan (needed for Worker custom domains); OVH keeps the registration and the Zimbra mailbox.
- Only the host babna.tn is indexed (`X-Robots-Tag: noindex` everywhere else, from `next.config.ts`); www.babna.tn redirects to babna.tn.
- Email: Resend free tier on babna.tn, both as Supabase's SMTP and as the app's `EMAIL_PROVIDER`. Details in `docs/production.md`.

## Bank transfer only at launch (2026-12-22)

- Mohamed: no D17, Flouci later (his Flouci account is not set up yet). Checkout, the order page and the order chat list only the methods whose number is set in the Worker env (`PAYMENT_RIB`, `PAYMENT_FLOUCI_NUMBER`, `PAYMENT_D17_NUMBER`); with none set, the chat falls back to bank transfer, never to a method without a number. With a single method, the chat does not ask "Payé avec".
- The fixed texts (home page, pricing page) now say "virement bancaire". When Flouci arrives: set `PAYMENT_FLOUCI_NUMBER` and add Flouci back to those texts (`fr.json`/`ar.json`: `payText` and the two home-page "Paiement" lines).

## Classic sign-up with password (2026-12-21)

- Mohamed asked for a simple sign-up form: prénom, nom, e-mail, téléphone, mot de passe, reachable from "Mon espace" and from the editor when the host saves the draft to order (`/connexion?mode=inscription`). Sign-in offers the password or a one-time code sent by e-mail each time.
- `signUpWithPassword` creates the user with the service key (`auth.admin.createUser`, `email_confirm: true`): no confirmation e-mail, so sign-up works before custom SMTP exists and the host can order straight away. The profile row (from the `handle_new_user` trigger) then gets the full name, phone and language. Without the service key it falls back to `auth.signUp`. No migration needed.
- The browser then signs in with `signInWithPassword`, so Supabase's per-IP sign-in limits count the visitor's IP, not the Worker's.
- Trade-off: addresses are not verified at sign-up. A honeypot field stops simple bots. If fake accounts appear, turn on Supabase "Confirm email" once SMTP is set up and drop `email_confirm: true`.
- Forgotten password: one-time e-mail code, then "Mot de passe" in the profile (`changePassword`). E-mail codes reach real customers only once custom SMTP is set up (the default mailer only sends to the Supabase team).
- Personal data (Mohamed, 2026-12-21): sign-up needs a ticked "J'accepte la politique de confidentialité"; `user_metadata.privacy_accepted_at` and `privacy_version` keep the proof (bump `PRIVACY_VERSION` in `auth.ts` when the policy changes). The policy is `/[locale]/confidentialite` (text in the dictionaries under `privacy`), linked from the footer, the sign-up form and under the RSVP button. It follows Tunisian law 2004-63 (INPDP) and is GDPR-compatible.
- The policy promises deletion of guest answers 12 months after the event and of payment proofs 12 months after the order (spec section 2). That automatic clean-up is not built yet: it must exist before launch.

## One price and paid options (2026-12-22)

- Mohamed: 59 TND for every template, paid options on top (chosen link 10 TND, opening video 15 TND), printable card free with every order. The three plans and the launch offer are gone; everything that depended on the plan (3D door, guest cap, export, footer line, `?to=Name`) is now the same for all invitations.
- The plan row keeps the key `essentiel` because it already cost 59 TND in both databases: the site charges the right price even before the migration has run. `premium` and `prestige` stay as inactive rows, since past orders point to them.
- An option is a row in `addons` (price, on/off) plus a line in `ADDONS` (`src/lib/payments/plans.ts`) and texts in `pricing.addons`. Orders list options in `orders.addon_keys`; `admin_confirm_order` copies them to `invitations.addon_keys`, which hosts cannot write. Rights to an option are read from that column.
- A live invitation can buy options later: an order of kind `upgrade` that holds only options.
- Chosen link: an order holds its link while its payment is checked, or 7 days when unpaid; the link is checked again at confirmation, where the admin can type another one agreed with the customer. If the invitation was already live, the former link goes to `slug_aliases` and redirects, so messages and printed QR codes keep working.
- `supabase/migrations/20261222000000_one_price.sql` is safe to run twice.

## Film of the opening, paid option (2026-12-22)

- Mohamed: "Version vidéo de l'ouverture", an MP4 for WhatsApp and Instagram status, sold as an option (addon `opening_video`, 15 DT). No music from us: the film has a silent sound track and the customer adds a song when posting it.
- A GitHub Actions job films the live invitation (`.github/workflows/opening-video.yml`, `scripts/film/`). Cloudflare's free plan cannot run a browser that long and phones cannot record a web page into a file. A film takes about 3 of the 2,000 free minutes a month of the private repository.
- The page's clock is moved by hand, one image at a time (`scripts/film/clock.js`): timers, CSS animations and template films all follow it, so the film is smooth at 30 images a second on a slow machine. New openings need nothing special as long as they use CSS, timers, `requestAnimationFrame` or `<video>`. Check a template quickly with `STILLS=1 node scripts/film/record.mjs <url> <folder>`.
- The film shows the closed opening, the opening, the first screen, then scrolls to the names, the date and the place (and scratches the gold foil when there is one). Buttons and hints are hidden. The invitation's address is not shown, because a story can be seen by people who are not invited.
- Flow: the customer presses "Créer ma vidéo" (`/compte/invitations/[id]/video`), `request_opening_video` checks that the option is paid, the site starts the job, the job calls `/api/opening-video` with a key valid for that film only and uploads to the private bucket `opening-videos`. The customer gets an e-mail. Nothing to do for Babna.
- Limits: one film at a time, 10 per invitation, 6 requests a day. Only the last film is kept, 30 days (Supabase's free storage is 1 GB).
- Secret: `GITHUB_VIDEO_TOKEN` on each Worker (docs/production.md). Without it the page says that the option is not available yet.

- The Worker is minified by Wrangler (`"minify": true`): the bundle had reached 2,805 KiB gzip, over our 2,800 KiB CI guard (free limit 3 MiB); minified it is 2,475 KiB.

## Speed on phones and full journey test (2026-12-22)

- `node scripts/perf/speed.mjs [base-url] /fr /demo-<slug> ...` (or `--demos`) loads pages as an iPhone 13 on slow 4G with an empty cache and prints one line per page. `node scripts/e2e/journeys.mjs [base-url]` plays a whole order (visitor, sign-up, payment proof, admin, guests, edits, card, account deletion) with a throw-away account; it needs an admin account in `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` and refuses babna.tn.
- While an opening loads, the page under it is `display: none` (`data-cold`), so its pictures, papers and fonts are fetched only after the page's `load` event. They used to compete with the code that answers the tap. A component under the opening therefore has no size when it mounts: wait for one with a ResizeObserver (see `ScratchDate`).
- Invitations have their own `src/app/i/globals.css` (an import of the site's): with a shared file, Next preloaded the site's seven font files on every invitation. On the site, the Arabic text font is not preloaded; the title font is, in both scripts, or the Arabic home page jumps.
- `public/_headers`: hashed build files are cached for a year, artwork for a day. When a picture changes under the same name, phones may show the old one for up to a day.
- The catalogue fetches the opened picture of a card on hover only, and the editor fetches the preview on phones only when it is asked for.
- Deleting an account: orders do not cascade from `auth.users`, so `deleteAccount` removes files and orders itself. Paid orders first leave a line in `audit_log` (`order.archive`: reference, amount, date, nothing about the person) for the accounts.
- Dates of orders and messages are always shown in `SITE_TIME_ZONE` (Africa/Tunis): the server runs in UTC and the phone does not.
- Sign-out closes the session of this device only.
- Host photos on iPhones: no Safari version can write WebP from a canvas, so `PhotoField` falls back to `@jsquash/webp` (Apache-2.0, WebAssembly, fetched with the first photo on those browsers only). `next.config.ts` replaces it with a stub on the server, to keep it out of the Worker bundle.

## Home page and site theme (2026-12-23)

- Mohamed asked for eight changes after looking at another invitation site (ideas only: no text, picture or layout was copied), plus burgundy and gold accents and a dark mode.
- Colours: the site's `<html>` has the class `site`, which redefines the brand tokens in `globals.css` (`--nuit` is the text colour, `--bleu-bab` the main accent, `--lagune` the second one, and so on). Invitations do not have the class, so their pages are unchanged; the editor preview is wrapped in `.guest-tokens`, which puts the original values back.
- In site components, use `bg-surface` and `text-on-accent` instead of `bg-white` and `text-white`: they follow the mode. The logo keeps its own colours, in its light and dark versions (`SiteLogo`).
- Dark mode follows the phone. `THEME_SCRIPT` sets `data-theme` before the first paint; the switch in the header stores a choice in `localStorage` only when it differs from the phone. The dark tokens apply on screen only, so printed orders stay dark on white.
- `.btn` sets `display` outside Tailwind's layers: hide a button with `!hidden`, `hidden` alone does nothing.
- Carousel (`TemplateCarousel`, codes in `CAROUSEL_CODES`): only the cards near the centre are in the page. It moves by itself only on screen, never with reduced motion, and a tap opens a preview with the live demo and the editor as next steps.
- The nine opening tiles were removed the same day (Mohamed): the carousel and the catalogue already show the openings.
- The five steps are Babna's own path (choose, fill in, order and pay by transfer, share, receive the Mabrouk messages; Mohamed: "they should be our steps, not the example", and on Dec 26 the Mabrouk message instead of the presence confirmation). Their demos are HTML and CSS (`StepDemos`), use the labels of the real screens and play only on screen. Prices there and in the questions come from `PLAN` and `ADDONS`.
- The free paper card shows on the home page (`#carte`) and as a third view in the template preview. In the catalogue, "Voir la carte" next to "Voir la démo" opens it in the palette chosen on the template. The favourites row there has side arrows for a mouse only (`pointer-fine`); a finger swipes it. Its pictures come from the real card (`scripts/thumbs/cards.mjs`): run it for a new template or when a card changes.
- The opening video (15 DT) was announced as "Bientôt" until a real film was made on staging on 2026-12-23; it is on sale since the migration `20261223210000_sell_opening_video.sql`.
- 2026-12-30, Mohamed: customers see the opening video as "Vidéo Save the date" (Arabic: "فيديو Save the date", the term couples use). Only the name changed: the key stays `opening_video`, and the `name` in the `addons` table is not shown anywhere. Not to be confused with the template Point de cœur, which has "Save the date" sewn on its card.
- The WhatsApp button links to `/api/contact`, which redirects to `ADMIN_WHATSAPP` when tapped: static pages are built without that setting. Without a number it falls back to Messenger, then e-mail.
- A new template needs an Arabic name in `src/lib/templates/names.ts` (a unit test checks it).

## Gift card in the template's artwork (2026-12-23)

- Mohamed: the card must be related to the template, printable, like a traditional paper invitation, without a QR code. A5 at 300 dpi; the PDF carries 3 mm of bleed with trim and crop boxes, so home printers see A5 and print shops find the bleed.
- The paper of each template and palette is a picture, `public/signature/card/<code>-<palette>.webp`, composed from the template's own art by `design/signature/_generator/card/paper_cards.py` (run `list.ts` first when palettes change). `src/lib/cards/art.ts` says where the words go, `art-draw.ts` draws them in the browser. A new Signature template needs an entry in both; a unit test lists what is missing. The retired templates keep the former plain card with its QR code.
- The card shows the main event only (the last of the programme), as on the first screen of the invitation.
- `next/font` puts a local fallback (Arial) in each family: `document.fonts.load` with the whole list fails at once where Arial is missing (Android), so the canvas loads fonts by their first family only.

## Every editor option shows in the preview (2026-12-23)

- The editor's steps have "Précédent" and "Suivant": words under the form on computers, beside the floating preview button on tablets, arrows alone there on phones (`StepButton`).
- Mohamed asked for a deep test of the options. `node scripts/e2e/options.mjs [base-url] [codes]` fills in every field and flips every section on each template on sale, in French and Arabic, and fails when the preview does not change. No account needed; run it after touching the editor or `SignatureView`.
- It found six switches that changed nothing: song, dress code, gifts, contact, date to scratch and gallery. Dress code and gifts now have their own text (`content.dressCode`, `content.gifts`), filled with a first sentence when ticked. A section that still waits for something (number, photo, text) says so under its box.
- Song by link: YouTube and SoundCloud do not allow a hidden player, so the invitation has a "Notre chanson" section whose player loads on the guest's tap (`src/lib/song.ts`). Music that starts with the opening needs an uploaded file, which is not built.
- Date to scratch: the templates whose opening prints the date on its card leave it out and show the foil just under the first screen. On Sceau de minuit the foil is on unless the host switches it off.
- `familyA` is the groom's family and `familyB` the bride's: Sceau de minuit prints each under the right name.
- Photos: the first is the couple photo, just above the calendar, on the templates with a photo spot (`signature.real`); the others are in "Nos moments", between the venue and the song or dress code. Without a photo spot (L'écrin, Sceau de minuit, Horizon, Gala) all of them are in the gallery.
- Paid options: the editor's Options tab lists them with their price. What the host ticks stays on the device (`babna:options`, `src/lib/payments/wanted.ts`), never in the invitation's content, and checkout opens with it ticked. Only the order charges it.
- The option is called "Nom de lien personnalisé" (Mohamed, was "Lien choisi"). The key stays `custom_link`.

## Point de cœur, the date sewn on the phone (2026-12-24)

- SG43 `point-de-coeur` follows the save-the-date video Mohamed made in another chat. The brief also came with another designer's video as inspiration: none of its names, monogram or skyline is used.
- The date is the host's own, so it cannot be a film: `stitch.ts` turns the figures 0-9 into satin stitches and draws them one by one on a canvas; `StitchedGate.tsx` moves the needle, the thread and the camera. The page prints the same stitches (`SewnDate`), so the opening ends exactly on the first screen. No library, no 3D.
- The fixed ornaments (wreath, corners, Sidi Bou Saïd, star, panel seam) are sewn by the same code offline (`design/signature/_generator/stitch/render.mjs`); linen and silk are computed by `cloth.py`. No photo and no licence to keep.
- Names and initials are ordinary text filled with a silk texture (`background-clip: text`), so any name works in both scripts. Up to 18 letters in all they share a line, otherwise each takes its own.
- The opening lasts 11.1 s and its clock starts when the pictures are ready. The card in HTML stays hidden until the camera steps back, so that Safari does not keep it enlarged in memory.
- Without a date on the card (not given yet, or under a foil to scratch) the machine sews the names instead (Mohamed, 2027-01-01: "only the heart is writing"): the letters of the template's font are filled with satin (`sewInk`), in one line or two, in both scripts.
- The needle glides once over what it sews while the stitches appear around it. Following every row and every curve shook the machine too much on an iPhone.
- Weddings and engagements only. The MP4 of the opening is the existing paid option, nothing specific to this template.
- Machine embroidery (2027-01-01, Mohamed: "only machine stitches", then a sewing machine doing the writing, after a screenshot he sent): even satin columns, filled hearts with a satin border, a double topstitched seam. The machine is our own Blender model (`machine.py`, `pip install bpy`) in three pictures: what stays, what goes up and down, the shadow. They are made for one angle (`TILT`, the same in `machine.py` and `StitchedGate.tsx`), and the cloth lies back with a CSS perspective: changing that angle means rendering them again.
- The camera starts far and inclined, comes closer in one move while the first figures are sewn (`FAR`, `NEAR`) and the date turns straight as it goes (`SLANT`). The machine's pictures are tall because the far view shows more of it.

## À la plume, the invitation written by a pen (2026-12-25)

- SG44 `a-la-plume`: Mohamed asked for "another template but with a traditional pen writing the invitation". A goose quill writes in French, a reed pen (qalam) in Arabic: each script with its own traditional pen.
- The names are the host's own, so nothing is filmed and no letter is prepared. `penmanship.ts` finds the way of the pen from the picture of the text in the template's font: thin each letter (a joined word in Arabic) to its middle line, walk it from the side one reads from, straight on at crossings, short branches first, dots last; each pixel of ink takes the moment the pen passes closest. It works on plain arrays, without a library, and is unit tested.
- One canvas draws the paper, the objects, the ink and the pen; the first screen of the page is the same drawing, finished. A screen reader gets the words from its label and from the hidden `h1`.
- Only the first family of the CSS font list is waited for: next/font adds a local stand-in (Arial, Times) that Android does not have, and its failure would let the pen write before the script arrives.
- The movement of the pen took three versions. Every letter of the five lines in 9 s turned the pen some 45 times a second ("shaking too much"); a pen gliding over the lines was calm but did not write ("should be more real and smooth"). Now the pen writes the names, the "&" and the flourish only, at the pace of a hand: the nib is always on its ink, quick on long strokes and slow in tight turns (speed with the cube root of the radius), with a short hop between strokes; the fingers move the nib and the arm follows the line, so the feather stays calm. The small lines come up by themselves in the way one reads: by hand they would take half a minute.
- The camera only goes down the card, never sideways.
- The opening lasts 12 to 15 s depending on the names, longer than the usual 8 to 10 s; "Passer l'animation" stays on screen while the pen writes.
- Three inks (sepia, garnet, blue) on the same ivory paper. Quill: Canva AI photo; inkwell: Blender; qalam and paper: computed (`design/signature/_generator/plume`); jasmine: the photo of SG5.
- With the date under a foil to scratch, the pen does not write it.

## Automatic data clean-up (2026-12-21)

- The privacy policy promises that guest answers (RSVP and Mabrouk wishes) are deleted 12 months after the event, and payment screenshots 12 months after they were sent. Migration `20261221000000_data_retention.sql` adds the SQL functions; `.github/workflows/retention.yml` runs `scripts/retention/purge.mjs` every day at 03:05 UTC.
- The event date is the latest ceremony start or end in the invitation's content (`invitation_event_date`), else `event_end_at`, else the last edit.
- A host who asks to keep answers longer: Babna sets `invitations.guest_data_keep_until`.
- Screenshot files are removed through the Storage API (Supabase refuses direct deletes from storage tables), then `forget_payment_proofs` removes their rows; the payment and the chat line stay, without the file.
- Only the service role can call these functions. The workflow cleans babna-dev with the GitHub secrets `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` and babna-prod with `SUPABASE_PROD_URL` + `SUPABASE_PROD_SERVICE_ROLE_KEY`; a step without its secrets skips. `--dry` counts without deleting.

## Found on Google (2027-01-01)

- Each public page has its own title and description (`seo` in the dictionaries), a canonical address and its own translation as `hreflang`; before, every page pointed to the two home pages. `pageMetadata` in `src/lib/site/seo.ts` writes them; a new public page calls it and is added to `INDEXED_PATHS` (the sitemap).
- `robots.txt` blocks nothing, on purpose: invitations, account pages and staging answer `noindex`, which a search engine only reads on a page it may open.
- Invitations say `noindex` twice: in the page and in a header set by `proxy.ts`. Calendar files (`/api/ics`) hold the event's details and had nothing: they get the header too.
- The link preview of the site is a fixed picture per language, `public/brand/partage-<fr|ar>.jpg`, made by `scripts/seo/share-image.mjs`.
- No FAQ or price data for Google: its results no longer show the first, and the second is for shops.

## Payment proofs over 1 MB (2027-01-01)

- Next refuses Server Action bodies over 1 MB by default, so a phone screenshot sent as a proof ended on "This page couldn't load" and nothing was saved. `bodySizeLimit` in `next.config.ts` now follows `PROOF_MAX_BYTES` (5 MB).
- Heavy pictures are reduced on the device first (`proof-image.ts`), so a 10 MB photo passes too. A request that fails before reaching the action shows a message in the chat instead of Next's error page.

## Mon espace shows your own data only (2027-01-01)

- The database rules (RLS) let an admin account read and change every customer's rows; the admin pages need it. So RLS alone does not make a list "mine": Mohamed's admin account saw a customer's invitation in Mon espace, could edit it, and his data export held everyone's.
- Every server action of the customer area now filters on the signed-in person (`owner_id` / `user_id`) as well. Admins work on customers' orders from `/admin` only. `tests/sql/own-data.test.ts` runs the actions as a customer and as an admin on the real migrations.

## Music: a list of songs or the host's own file (Jan 1 2027)

- Mohamed: "remove the youtube link [...] we add a list of songs and if they want their own they need to upload a mp3 song". YouTube allows no hidden player, so a link could never start with the opening.
- Suggested songs (12 for weddings, 3 for parties; Mohamed had the oriental and professional ones removed the same day): 15 recordings by Kevin MacLeod from his site incompetech.com, CC BY 4.0 (commercial use allowed, author named). The name is at the end of the invitation and on `/credits`. List, source pages and rule in `src/lib/songs.ts`, files made by `scripts/songs/build.sh` (90 s at most, about 1 MB each).
- They are served by `/api/songs/<id>`, which answers byte ranges: Cloudflare's static assets ignore `Range`, and iPhones ask for audio that way.
- Own file: cut and turned into a 90 s MP3 on the device (`cut-song.ts`), stored in the public bucket `invitation-songs` (migration `20270101000000_invitation_songs.sql`).
- An invitation that already has a link keeps its player until the host chooses a song; the editor offers no way to add one.
