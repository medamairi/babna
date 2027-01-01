# Babna (بابنا) · Product and Technical Specification

Version 3 (merged) · 29 November 2026 · Single source of truth

This document replaces the two earlier specs ("Product and Technical Specification" v1 of 14 Nov and "Technical Specification" v2 of 28 Nov) and the decision table of the Development Plan. Where they disagreed, the choice made here wins, and section 2 lists every such choice. The code repository keeps a copy at `docs/specification.md`.

Market: Tunisia first (French and Arabic, TND), then North Africa and France (EUR, GDPR).
Tool rule: only 100% free tools and free tiers, plus Claude and Gemini Pro (Gemini for image work). No Canva. UI UX Pro Max for the design system, Three.js for 3D. We never produce audio: the host chooses a suggested free-licence song or adds their own file.

---

## 1. Product in one paragraph

A host picks a template, fills in a form adapted to the event type, sees a watermarked draft link, pays (manual payment at launch), and receives a live link that guests open on their phone. Opening it plays a short opening animation chosen from a library (door, envelope and wax seal, veil, folded card, jasmine, wave, scratch-to-reveal date, balloons, grid; the door also in 3D on capable phones) that also starts the host's song. Guests read the details, RSVP, and send a "Mabrouk" message to the host on WhatsApp. Every edit the host makes appears on the same live link within 10 seconds. Every paid link comes with a free printable and shareable invitation card (PDF + image) in the template's own artwork.

**Positioning:** "L'invitation qu'on ouvre / الدعوة التي تُفتح". The brand name Babna ("our door") is the opening gesture.

**Differentiators:** the opened invitation (3D door, 2D fallback); one link for a multi-day wedding (henna, outia, contract, party, sabeh); bilingual FR/AR by design with full RTL; live edits with a visible "Updated" banner; WhatsApp-first sharing and Mabrouk box; free printable card in the template's artwork; personal per-guest links as a paid extra.

---

## 2. Decisions that merge the earlier documents

| Topic | Earlier options | Decision | Why |
|---|---|---|---|
| Payment at launch | Konnect at launch (v1, dev plan) vs manual only (v2) | **Manual only**: bank transfer at launch (Mohamed, 2026-12-22: no D17; Flouci added once his Flouci account exists), the host uploads a screenshot or reference, an admin confirms. Konnect and others plug in later behind the same `PaymentProvider` interface. | No business registration at start (business study v3). Manual works from day one. |
| Live updates for open pages | Supabase Realtime for every guest (v2) vs polling every 60 s (v1) | **Poll a tiny cached version endpoint every 10 s while the page is visible**, plus on tab focus. Realtime only inside the editor (co-editors, V2). | Meets the 10 s target; the Supabase free tier allows only ~200 concurrent realtime connections for the whole project. |
| Email | Resend (v1) vs Brevo (v2) | **Resend first, Brevo as backup**, behind one `EmailProvider` interface. | Simpler API; switching is a setting. |
| Song | Upload, link, or a "free library" | **A short list of suggested songs, or the host's own file** (cut to 90 s). No YouTube link. Plays from the opening. | Mohamed, Jan 1 2027. Suggested songs only under a licence that allows commercial use, author named (`src/lib/songs.ts`). |
| Invitation URL | `/i/[slug]` (dev plan) vs `/[slug]` (v2, business study) | **`babna.tn/<slug>`** for invitations, `babna.tn/<slug>/g/<code>` for personal guest links. Site pages live under `/fr/…` and `/ar/…`, and slugs are checked against a reserved-word list. | Short, shareable link as promised to customers, with no clash with site pages. |
| Custom slug | Any plan (v1) vs Prestige (v2) | **Auto slug by default** (for example `amira-youssef-7k2`); the **chosen slug `babna.tn/<names>` is a paid option, 10 TND**, bought with the invitation or later. The former link then redirects to the new one. | Mohamed, 2026-12-22. |
| Sign-up and sign-in | Passwordless email code / magic link only (v3) | **Classic account: prénom, nom, e-mail, téléphone, mot de passe**, created from "Mon espace" or when the host saves the draft to order. **Sign-in by password or by a one-time e-mail code**, the host chooses. Forgotten password = e-mail code, then a new password in the profile. | Mohamed, 2026-12-21: simple and familiar; the phone is needed for WhatsApp follow-up. |
| Draft before account | Account required (v2) vs start without account (v1) | **Start without an account** (saved in the browser); sign in to save to the cloud or get the draft link. | More drafts, more sales. |
| Draft link limits | Not set (v2) vs 30 days / 25 viewers (v1) | **Draft link: watermark "Brouillon / مسودة", `noindex`, expires 30 days after last edit, max 25 unique viewers.** | Draft must not replace the paid link. |
| MVP event types | 4 types (v1) vs 3 (v2) | **Wedding (multi-ceremony), engagement, birthday.** Corporate and conference after MVP. | Weddings are the core market. |
| Personal guest links | Should-have (v1) vs V2 paid add-on | **Paid add-on, V2** (49 / 89 / 129 TND by guest count). Database and URL shape ready from MVP. | Business study v3. |
| Door QR check-in | Phase 2 | **Separate paid option, V2** (79 TND), for corporate and special events. | Most salles des fêtes do not scan guests. |
| Mabrouk box | Not in v1 | **MVP**: guest writes a message, taps "Send on WhatsApp" (free `wa.me` link to the host's number); optional saved copy for the thank-you page. | Business study v3, zero cost. |
| Free printable card | Not in v1 | **MVP**: A5 PDF (print) + PNG (WhatsApp/Instagram) in the template's own artwork, FR, AR or both, like a traditional paper invitation, no QR code. | Business study v3, gift with every paid link; no QR code: Mohamed, 2026-12-23. |
| Data retention | 6 months (v1) vs 12 months (v2) | **Guest data deleted 12 months after the event** unless the host extends; payment proofs deleted after 12 months; invoices kept as tax law requires. | Longer thank-you period; still minimal. |
| Availability target | 99.5% (v1) vs 99.9% (v2) | **99.9% for invitation pages** (edge cached). | The invitation page is sacred. |
| Analytics | Cloudflare / Umami (v1) vs PostHog (v2) | **Cloudflare Web Analytics** (cookieless, no banner); PostHog free tier optional later for the funnel. | No consent banner needed. |
| Template look | Heritage crafts (v1 design) | **Modern, cool colours** (v2 catalogue): 21 templates in 6 themes, 9 at launch. | Mohamed's feedback, 29 Nov. |
| Opening animation | One door opening for every template | **Library of 9 openings** (door, envelope & wax seal, veil, folded card, jasmine, wave, scratch-to-reveal date, balloons, grid). Each template has a recommended one; the host can switch it in the editor at no extra cost. The door has a 3D version on capable phones. All drawn in code (CSS/SVG/canvas), light on every template. | Mohamed, 3 Dec: "all our templates open with a door, we need to diversify". Competitors play heavy pre-rendered videos; ours stay light and live-editable. |

---

## 3. Users and roles

| Role | Who | Main goals |
|---|---|---|
| Visitor | Anyone browsing | See templates, try one with their names, start a draft without signing up |
| Host (customer) | Couple, parent, company | Build, pay, share, edit, follow RSVPs |
| Co-editor (V2) | Family member invited by the host | Edit one invitation |
| Guest | Person who receives the link | Open, listen, read, RSVP, get directions, send Mabrouk |
| Usher (V2) | Door staff | Scan QR passes, see arrivals, work offline |
| Partner / Pro (V2) | Planner, venue, designer | Manage many clients' invitations |
| Admin | Mohamed and the team | Templates, orders, manual payment confirmation, refunds, moderation, stats |

---

## 4. Functional requirements

Priority: **M** = MVP (launch), **V2** = before summer 2027, **V3** = later.

### 4.1 Public site
| ID | Requirement | P |
|---|---|---|
| F-PUB-01 | Home in French and Arabic (`/fr`, `/ar`), language switch, English later | M |
| F-PUB-02 | Template catalogue by theme (Mer, Nature, Ciel & lumière, Minimal moderne, Fêtes, Lieux de Tunisie), filter by event type, colour, language, 2D/3D | M |
| F-PUB-03 | Live demo of each template in FR and AR, including the opening and RSVP | M |
| F-PUB-04 | "Try it with my names": two names and a date personalise the demo instantly | M |
| F-PUB-05 | Pricing page in TND (EUR later) | M |
| F-PUB-06 | FAQ, WhatsApp and email contact, legal pages | M |
| F-PUB-07 | SEO-optimised marketing pages in FR and AR | M |

### 4.2 Accounts and customer space
| ID | Requirement | P |
|---|---|---|
| F-ACC-01 | Sign up with first name, last name, email, phone and password (from the menu or when ordering); sign in with email + password or with a one-time email code; Google later | M |
| F-ACC-02 | Phone sign-in by SMS or WhatsApp code | V2 |
| F-ACC-03 | Profile: name, phone, interface language, invoicing details | M |
| F-ACC-04 | Customer space: My invitations (drafts, live, past), Favourites, Orders and receipts, Profile | M |
| F-ACC-05 | Delete account and export personal data | M |
| F-ACC-06 | Duplicate an invitation | M |
| F-ACC-07 | Invite co-editors to one invitation | V2 |

### 4.3 Templates and favourites
| ID | Requirement | P |
|---|---|---|
| F-TPL-01 | A template declares its event types, languages, plans, palettes (3 curated), font pair, recommended opening from the opening library (2D, plus 3D for the door) | M |
| F-TPL-02 | Favourites: add, remove, list; anonymous favourites kept in the browser and merged at sign-up | M |
| F-TPL-03 | Preview any template with the host's own content before choosing | M |
| F-TPL-04 | Switching template keeps all content | M |
| F-TPL-05 | Theme options limited to what stays beautiful: palette, photo position, opening (any of the 9 in the library; the door in 3D on capable phones) | M |
| F-TPL-06 | Admin publishes, hides and versions templates; configuration changes need no deploy | M |

### 4.4 Invitation editor
| ID | Requirement | P |
|---|---|---|
| F-EDT-01 | Step-by-step form from the event type schema: details, ceremonies, design, media, options, preview | M |
| F-EDT-02 | Multi-ceremony wedding: henna, hammam, contract signing, outia/jelwa, party, sabeh, custom; each with date, time, time zone, venue, map pin, dress code, note | M |
| F-EDT-03 | Every text field in French, Arabic or both; missing language falls back to the other | M |
| F-EDT-04 | Venue picker with OpenStreetMap search (Photon/Nominatim), "Open in Google Maps" button for guests (no Waze: not used in Tunisia, Mohamed Dec 20) | M |
| F-EDT-05 | Photos (cover, couple, gallery) with in-browser crop and compression, max 1600 px, WebP | M |
| F-EDT-06 | A suggested song (listen, choose) or the host's own file (MP3, M4A or a video), start time, rights confirmation checkbox | M |
| F-EDT-07 | Side-by-side live preview (toggle on mobile), update under 100 ms after typing | M |
| F-EDT-08 | Autosave; version history of published versions with restore | M |
| F-EDT-09 | Sections switched on or off: countdown, programme, map, gallery, dress code, gifts (RIB, D17 or "your presence is our gift"), FAQ, contact (call, WhatsApp), Mabrouk box | M |
| F-EDT-10 | Optional invitation password / PIN | M |
| F-EDT-11 | AI wording assistant (Gemini) in FR, AR, Darija; never sends guest personal data | V2 |

### 4.5 Draft, checkout and publication
| ID | Requirement | P |
|---|---|---|
| F-PAY-01 | Free draft link: "Brouillon / مسودة" watermark, `noindex`, 30-day expiry, 25 unique viewers max | M |
| F-PAY-02 | Checkout: one price (59 TND) + paid options, total in TND including VAT, unique order reference (for example `BAB-2481`) | M |
| F-PAY-03 | Manual payment: instructions for each method Babna has set up (bank transfer at launch, Flouci later; a method appears only when its number is set); host uploads a screenshot or transaction number; order is "awaiting confirmation" until an admin confirms | M |
| F-PAY-04 | Reminder to the host and alert to the team (email, plus WhatsApp link for the admin) for orders waiting more than 2 hours | M |
| F-PAY-05 | On confirmation: link goes live, watermark removed, receipt emailed | M |
| F-PAY-06 | Free gift: printable A5 PDF + PNG invitation card in the template's own artwork, FR/AR/both, no QR code, downloadable from the customer space | M |
| F-PAY-07 | Promo codes and partner referral codes | M |
| F-PAY-08 | Buy an option later for an invitation that is already live | M |
| F-PAY-09 | Refunds from the back-office | M |
| F-PAY-10 | Online payment (Konnect first, then Flouci API, ClicToPay, Paymee) through `PaymentProvider`, once the business is registered; only a verified webhook marks paid | V2 |
| F-PAY-11 | EUR payments for France (Stripe via an EU entity) | V3 |

### 4.6 Live link and real-time edits
| ID | Requirement | P |
|---|---|---|
| F-LIV-01 | Stable URL `babna.tn/<slug>`; chosen slug as a paid option (former links keep working) | M |
| F-LIV-02 | A published edit is visible to every guest within 10 seconds, including pages already open | M |
| F-LIV-03 | "Mis à jour / تم التحديث" banner listing what changed (date, time, venue) for guests who already saw an older version | M |
| F-LIV-04 | Share preview (Open Graph image per invitation and language) for WhatsApp, Messenger, Instagram | M |
| F-LIV-05 | Share kit: copy link, WhatsApp share button, QR PNG | M |
| F-LIV-06 | Add to calendar (ICS and Google Calendar link) per ceremony | M |
| F-LIV-07 | Life-cycle modes: before (countdown, RSVP), event day (live schedule, "running late" banner), after (thank-you page with photos and wishes) | V2 |
| F-LIV-08 | Unpublish or archive | M |

### 4.7 Guests, RSVP, Mabrouk and check-in
| ID | Requirement | P |
|---|---|---|
| F-GST-01 | Public RSVP: name, yes/no/maybe, number of people, attendance per ceremony, message; Turnstile + rate limit | M |
| F-GST-02 | RSVP dashboard: totals per ceremony, list, CSV/XLSX export, daily digest email | M |
| F-GST-03 | Mabrouk box: message + "Send on WhatsApp" (`wa.me/<host>?text=`), optional saved copy with guest consent | M |
| F-GST-04 | Guest list: add by hand, paste, CSV import; groups (bride's family, groom's family, friends, colleagues) | V2 |
| F-GST-05 | Personal invitations (paid add-on): link per guest or family with their name, seat limit, and only the ceremonies their group is invited to | V2 |
| F-GST-06 | Personal printable card per guest (same design, guest name, QR to personal link) | V2 |
| F-GST-07 | Send personal links one by one through WhatsApp click-to-chat | V2 |
| F-GST-08 | QR door check-in (paid option): QR per personal invitation; usher PWA scans, shows name and seats, warns on duplicates, works offline and syncs | V2 |

### 4.8 Back-office
| ID | Requirement | P |
|---|---|---|
| F-ADM-01 | Templates, themes, event types, plans, add-ons, promo codes | M |
| F-ADM-02 | Orders queue: see proofs, confirm or reject manual payments, refund, resend receipt, extend a link | M |
| F-ADM-03 | Customers and invitations, content moderation (report button on invitations) | M |
| F-ADM-04 | Dashboard: sales per day, draft to paid conversion, top templates | M |
| F-ADM-05 | Partners and commissions | V2 |

### 4.9 Price and options (Mohamed, 2026-12-22)

| Item | TND | Includes |
|---|---|---|
| Invitation, any template | 59 | Everything built: all openings (3D door on capable phones), up to 10 ceremonies, FR + AR, song, map, countdown, unlimited RSVPs with Excel export, unlimited edits, no "Créé avec Babna" line, free printable card (PDF + PNG) |
| Option: customized link name | 10 | `babna.tn/<names>` instead of the automatic link |
| Option: "Vidéo Save the date" | 15 | MP4 of the opening for WhatsApp and Instagram status, made by the customer from their account |
| Option: personal links (V2) | to decide | One link per guest or family |
| Option: door QR (V2) | to decide | QR per guest + usher app |

This replaces the Essentiel / Premium / Prestige plans (59 / 129 / 249) and the launch offer. Nothing is advertised before it is built.

---

## 5. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NF-01 | Performance | Invitation page before opening: initial JS under 100 KB compressed (hard ceiling 200 KB), LCP under 2.5 s on a mid-range Android over 4G, under 4 s on 3G. 3D scene and song load only after the tap. 3D budget under 400 KB per scene including models and textures |
| NF-02 | 3D fallback | Device check (WebGL, memory, cores, Save-Data, slow network, `prefers-reduced-motion`) chooses 2D automatically; 3D always skippable |
| NF-03 | Availability | Invitation pages 99.9%, served from the edge cache so they open even if the database is down. No deploys on Friday to Sunday evenings without a rollback plan |
| NF-04 | Scalability | 2,000 guests opening one invitation within an hour; 50 events on the same weekend; 50,000 page views a day on free tiers |
| NF-05 | Real-time | Published edits visible within 10 s (poll of cached version endpoint) |
| NF-06 | Security | RLS on every table; HTTPS; HttpOnly secure cookies; unguessable draft tokens and guest codes; signed, time-limited upload URLs with server-side type and size checks; Turnstile and rate limits on RSVP, sign-up and checkout; admin 2FA; secrets never in the repo or browser; Dependabot; OWASP Top 10 review before launch |
| NF-07 | Privacy | Privacy policy page `/confidentialite` (FR/AR) linked from footer, sign-up and RSVP; consent checkbox at sign-up with timestamp; Tunisian law 2004-63 (INPDP declaration before scale), GDPR-ready (EU database region from day one); host is controller of the guest list, we are processor; minimal data, guests need no account; guest data deleted 12 months after the event |
| NF-08 | Languages | FR and AR at launch, EN later; all text in message files; CSS logical properties only; mixed Arabic/Latin text handled; Western digits (0123456789) everywhere, Arabic pages included (no Eastern Arabic digits); TND with 3 decimals; time zone per ceremony |
| NF-09 | Accessibility | WCAG 2.1 AA for site, editor and the invitation's information layer; song never autoplays, visible play/pause |
| NF-10 | Compatibility | Last 2 versions of Chrome, Safari, Samsung Internet, Firefox; WhatsApp, Facebook and Instagram in-app browsers; Android 9+, iOS 15+ |
| NF-11 | Backups | Nightly `pg_dump` to R2 through GitHub Actions, encrypted, kept 30 days, restore tested monthly; daily ping prevents the free Supabase project from pausing |
| NF-12 | Observability | Sentry (free), UptimeRobot (free), Cloudflare Web Analytics; alert when any free limit reaches 80% |
| NF-13 | Maintainability | TypeScript strict; tests for payments, publishing, RSVP; every change through a pull request with green checks |
| NF-14 | Cost | 0 TND of tools at launch; under 100 TND a month until ~2,000 paid invitations a year (Supabase Pro ~$25 before summer 2027) |
| NF-15 | Portability | Standard Postgres, S3-compatible storage, no provider-only code paths |

---

## 6. Functional architecture

```
                ┌───────────────────────────────────────────┐
 Visitor/Host ─►│ Public site │ Catalogue │ Editor │ Customer │
                │             │           │        │ space    │
                └──────┬──────────┬─────────┬─────────┬──────┘
                       │          │         │ publish │ checkout
 Guest ────────► Invitation renderer  babna.tn/<slug>   (edge cached)
                 2D/3D opening · song · RSVP · Mabrouk · calendar
 Usher (V2) ───► Check-in PWA (offline)
                       │
     ┌─────────────────┴──────────────────────────────────────┐
     │ Core modules                                             │
     │ Identity · Templates & themes · Invitations & versions   │
     │ Publishing & cache · Guests & RSVP · Orders & payments   │
     │ Media · Printable cards · Notifications · Admin · Stats  │
     └─────────────────┬──────────────────────────────────────┘
                       │
        Postgres (Supabase) · R2 storage · Email · Payment providers
```

| Module | Responsibility |
|---|---|
| Identity | Sign-in, roles (host, admin; later co-editor, partner, usher), profile, export, deletion |
| Templates & themes | Event types and schemas, template manifests, palettes, fonts, scenes, favourites |
| Template engine | Manifest + content + theme → page; section library; 2D and 3D openings |
| Editor | Schema-driven form, autosave, live preview, validation |
| Publishing | Draft tokens, slugs, watermark, versions, change summary, cache purge, version endpoint, OG images |
| Guests & RSVP | RSVP, Mabrouk, exports, digests; V2 guest list, groups, personal links |
| Orders & payments | Plans, add-ons, promo codes, `PaymentProvider` (`ManualProvider` first), proofs, confirmation, refunds, receipts |
| Printable cards | Render A5 PDF + PNG from the template's artwork |
| Media | Signed uploads to R2, image processing, audio validation and links |
| Notifications | Email via `EmailProvider`; admin alerts |
| Admin | Back-office screens and audit log |

---

## 7. Template engine and catalogue

A template is data plus a small set of reusable components:
1. **Manifest (JSON)**: id, code (for example `S1`), name FR/AR, theme, supported event types, languages, plans, 3 palettes (light, sky, mid, deep, accent, ink), font pair (Latin + Arabic), opening scene id (2D required, 3D optional), section layout and variants.
2. **Sections**: hero, names, ceremonies, countdown, programme, map, gallery, music, RSVP, Mabrouk, dress code, gifts, FAQ, contact, footer.
3. **Opening scenes**: a shared library of 2D openings (CSS/SVG, one small canvas for the scratch card) parameterised by palette, monogram, names and date; each template recommends one and the host may pick another. The door also has a React Three Fiber scene for Prestige.
4. **Assets**: motifs drawn from Gemini drafts, redrawn as vectors in Inkscape, optimised with SVGO.

**Event type** = a Zod schema (with FR/AR labels) for the content form, plus the sections it needs.

**Catalogue v2 (modern, cool colours, 21 templates, ★ = launch, 9 total)**

| Theme | Templates |
|---|---|
| 1 Mer | ★ S1 Lagune, ★ S2 Horizon, S3 Écume |
| 2 Nature | ★ N1 Olivier, N2 Palmeraie, N3 Jasmin Moderne |
| 3 Ciel & lumière | K1 Aube, ★ K2 Nuit d'été, K3 Mirage |
| 4 Minimal moderne | M1 Chaux, ★ M2 Arche, M3 Monogramme |
| 5 Fêtes & semaine | ★ F1 Semaine de Fête, ★ F2 Confetti, F3 Pop |
| 6 Lieux de Tunisie | ★ T1 Sidi Bou Saïd, T2 Hammamet, T3 Kairouan (skyline silhouette only, no sacred text), ★ T4 Sahara, T5 Djerba, T6 Kerkennah |

Template fonts: Instrument Serif or Outfit (Latin) with Alexandria, Readex Pro or Tajawal (Arabic), all Google Fonts (OFL), self-hosted. Avoid heritage tile/carpet/pottery patterns and warm terracotta palettes for templates.

**Signature 3D opening ("Bab")**: a modern, minimal arched door in the template's palette swings open, light pours through, the card rises and the names write themselves. One parameterised scene serves every invitation; per-template 3D scenes come later. Build time estimate: about 2.5 working days per 2D template once the engine exists, plus about a week per 3D scene.

---

## 8. Real-time updates

1. The editor autosaves to `invitations.content_draft`. Nothing public changes.
2. The editor preview renders locally from form state (instant, free).
3. "Publish changes" (button, so guests never see half-typed text) creates a new `invitation_versions` row, computes a change summary (date, time, venue), sets `published_version`, and purges the edge cache for `/<slug>` and `/api/v/<slug>`.
4. New visitors get the new version from the edge.
5. Open pages poll `/api/v/<slug>` (a few bytes, cached ~5 s at the edge) every 10 s while visible and on focus. When the version changes they fetch the new content and show the banner, without a full reload.
6. The browser remembers the last version seen, so returning guests see what changed.
7. Co-editors (V2) use Supabase Realtime inside the editor only.

---

## 9. Technical architecture and stack

```
 Phone ──HTTPS──► Cloudflare (DNS · CDN cache · WAF · Turnstile)
                     │
                     ▼
            Next.js on Cloudflare Workers (OpenNext adapter)
            ├─ /fr, /ar        marketing, catalogue, customer space, editor, admin
            ├─ /<slug>         invitation renderer (cached, purged on publish)
            └─ /api/*          version, RSVP, uploads, publish, checkout, OG, card
                     │                     │                  │
                     ▼                     ▼                  ▼
            Supabase (EU): Postgres   Cloudflare R2       Resend / Brevo
            + RLS, Auth, Realtime     photos, songs,      (email)
            (editor only)             proofs, cards       Payment providers (V2)
                     │
            GitHub Actions nightly: pg_dump → encrypt → R2
```

| Layer | Choice | Cost |
|---|---|---|
| Language | TypeScript (strict) | Free |
| Framework | Next.js (App Router, React 19) | Free |
| Hosting | Cloudflare Workers via OpenNext; Cloudflare CDN, DNS, Turnstile, Web Analytics | Free tier (commercial use allowed). Vercel Hobby is excluded (non-commercial only) |
| Database / auth | Supabase Postgres in an EU region, Supabase Auth (email + password, email code, Google) | Free, then $25/month before summer 2027 |
| Storage | Cloudflare R2 (S3 API). Fallback: Supabase Storage if a card cannot be added | Free up to 10 GB |
| Styling | Tailwind CSS (logical properties), Radix primitives / shadcn-style components | Free |
| Design system | UI UX Pro Max skill, committed into the repo under `.claude/skills` | Free |
| i18n | Next.js built-in i18n routing with typed FR/AR dictionaries (`/fr`, `/ar`, `dir="rtl"`); next-intl can be added later if pluralisation needs grow | Free |
| Forms | React Hook Form + Zod (shared browser/server validation) | Free |
| 3D | Three.js + React Three Fiber + Drei, glTF with Draco/meshopt | Free |
| 2D animation | CSS/SVG + GSAP (free licence) | Free |
| Share images, cards | Satori + resvg (OG and PNG card), pdf-lib (A5 PDF), qrcode | Free |
| Maps | OpenStreetMap (Leaflet or MapLibre), Photon/Nominatim search, Google Maps deep links | Free |
| Email | Resend (3,000/month), Brevo backup (300/day) | Free |
| Tests | Vitest, Playwright, Lighthouse CI | Free |
| CI/CD | GitHub Actions (private repo, 2,000 min/month) | Free |
| Monitoring | Sentry, UptimeRobot, Cloudflare Web Analytics | Free |
| Design tools | Gemini Pro (images), Inkscape, Blender, Penpot or Figma free | Free / already paid |

**Free-tier watch** (recheck at sign-up): Workers ~100k requests/day, 10 ms CPU, 3 MB compressed bundle; Supabase 500 MB DB, 50k MAU, pauses after 7 idle days, no downloadable backups; R2 10 GB, free egress; Resend 3,000/month.

**Week-1 risk check:** measure the OpenNext bundle against the 3 MB Workers limit with the 3D scene included. Fallbacks: split the invitation renderer into a separate light Worker, Netlify free, or Workers paid ($5/month).

---

## 10. Data model

All tables have `id uuid`, `created_at`, `updated_at`. Multilingual text is `jsonb {"fr": "...", "ar": "..."}`.

| Table | Key fields |
|---|---|
| profiles | user_id (auth), full_name, phone, locale, role (host/admin/partner), invoicing jsonb |
| event_types | key (wedding, engagement, birthday…), name i18n, sections, active |
| themes | key (mer, nature, ciel, minimal, fetes, lieux), name i18n, sort |
| templates | code (S1…), slug, name i18n, theme_id, manifest jsonb, event_type_keys, has_3d, is_launch, status, sort |
| favourites | user_id, template_id (unique pair) |
| invitations | owner_id, event_type_key, template_id, palette_index, slug, status (draft/awaiting_payment/live/archived), plan_key, content_draft jsonb, published_version, languages, pin_hash, draft_token, draft_expires_at, host_whatsapp, event_end_at, live_until |
| invitation_versions | invitation_id, version, content jsonb, theme jsonb, change_summary jsonb, published_at, published_by |
| ceremonies | invitation_id, kind, title i18n, starts_at, ends_at, timezone, venue_name, address, lat, lng, dress_code i18n, notes i18n, sort |
| media_assets | invitation_id, owner_id, kind (photo/audio/audio_link/og_image/card_pdf/card_png/payment_proof), storage_key, url, mime, size_bytes, width, height, duration_s, status |
| rsvps | invitation_id, guest_id (null for public), name, status, seats, ceremony_ids, message, ip_hash |
| mabrouk_messages | invitation_id, guest_name, message, consent_public (only when the guest agrees to save a copy) |
| plans | key, name i18n, prices jsonb by currency, limits jsonb, active |
| addons | key, name i18n, prices jsonb, active |
| orders | reference (BAB-xxxx), user_id, invitation_id, plan_key, addon_keys, amount, currency, status (pending/awaiting_confirmation/paid/rejected/cancelled/refunded), promo_code_id |
| payments | order_id, provider (manual/konnect/…), method (flouci/d17/transfer/card), provider_ref, amount, proof_asset_id, status, verified_at, verified_by, raw_payload |
| promo_codes | code, kind, value, valid_from, valid_to, max_uses, used_count, partner_id |
| audit_log | actor_id, action, entity, entity_id, data |
| V2 | guest_groups, guests (personal_code, seats_allowed, group_id), checkins, collaborators, partners, commissions |

Rules: the renderer reads only `invitation_versions`, never `content_draft`; RLS lets owners (and later collaborators) read and write their rows; anonymous users only reach data through server routes (RSVP insert on live invitations, rate limited); only admins read others' orders and payments; plan limits are checked on the server on save and publish.

---

## 11. Main flows

**Create → pay → live**: pick template (no account) → editor (draft in browser) → sign in to save → "Get my draft link" (watermarked) → choose plan → order reference + manual payment instructions → upload proof → admin confirms → first `invitation_versions` row → live → receipt email + free printable card + share kit.

**Edit after publish**: edit → autosave → "Publish changes" → new version + change summary → cache purge → open pages see it within 10 s with the banner.

**Guest**: open link → tap to open (3D or 2D, song starts) → read → RSVP (Turnstile) → Mabrouk on WhatsApp → add to calendar / directions.

---

## 12. Delivery plan (11 weeks)

| Milestone | Weeks | Done when |
|---|---|---|
| M0 Foundations | 1 | Repo, CI, FR/AR routing with RTL, design tokens, DB schema + RLS, Workers proof of concept with the 3D door and bundle measured |
| M1 Accounts and customer space | 2 | Sign up in Arabic, edit profile, delete account |
| M2 Template engine and catalogue | 3–4 | Catalogue by theme, demos, favourites, 3 launch templates (S1 Lagune, N1 Olivier, M2 Arche) with 2D openings; content renders in all 3 in FR and AR |
| M3 Editor | 5–6 | Full multi-ceremony wedding in Arabic with photos and song, saved and restored |
| M4 Renderer, draft, live updates | 7 | Venue edit appears on two open phones within 10 s with banner; WhatsApp preview correct |
| M5 Checkout, manual payment, printable card | 8 | Order → proof → admin confirm → live link, receipt and card PDF/PNG |
| M6 RSVP, Mabrouk, back-office | 9 | 50 test RSVPs in FR/AR with correct totals and export; Mabrouk opens WhatsApp; admin dashboard |
| M7 3D, templates, hardening, soft launch | 10–11 | 3D door on Prestige with fallback, all 9 launch templates, Lighthouse budget green, security review, backup restore tested, 20 first customers |

After MVP (V2, before summer 2027): personal links, door QR and usher app, life-cycle modes and thank-you page, co-editors, Konnect, AI wording, Pro plan, the remaining 12 templates.

---

## 13. Accounts needed (all free)

| # | Account | When | Notes |
|---|---|---|---|
| 1 | GitHub private repo `medamairi/babna` | Now | Mohamed creates it; Claude GitHub App installed on it |
| 2 | Supabase (staging + production, EU region) | M0 | Two free projects |
| 3 | Cloudflare (Workers, R2, Turnstile, DNS) | M0 | R2 may ask for a card; fallback Supabase Storage |
| 4 | Google Cloud OAuth client | M1 | No billing |
| 5 | Resend | M1 | Needs the domain for our own sender |
| 6 | Domain `babna.tn` (+ `babna.com.tn` defensive) | Before M5 | Paid, needs a Tunisian resident; the only non-free item |
| 7 | Sentry, UptimeRobot | M6–M7 | Free plans |
| 8 | Konnect | V2 | Needs a registered business |

---

## 14. Risks

| Risk | Mitigation |
|---|---|
| Next.js bundle over the 3 MB Workers free limit | Measure in M0; separate renderer Worker or Netlify free |
| 3D too heavy on mid-range phones | 2D default on weak devices; 400 KB budget; 3D only after tap |
| Supabase free project pauses or lacks backups | Daily ping, nightly dump to R2, Supabase Pro before summer |
| Manual payment workload | Fine up to ~10–20 orders/day; online gateway in V2 |
| Music rights | Host confirms rights; links instead of uploads possible; takedown process |
| INPDP declaration | Legal/ops thread before scale |
