# Babna · بابنا

**L'invitation qu'on ouvre / الدعوة التي تُفتح.** Digital invitations in French and Arabic that open like a door, play the host's own song, collect RSVPs and stay up to date on the same link. Tunisia first, then North Africa and France.

- Product and technical specification (single source of truth): [docs/specification.md](docs/specification.md)
- Decisions log: [docs/decisions.md](docs/decisions.md)
- Production on babna.tn (Workers, release, domain, keys): [docs/production.md](docs/production.md)

## Stack (all free tiers)

Next.js 16 (App Router, TypeScript strict) on Cloudflare Workers through OpenNext · Supabase Postgres + Auth (EU) · Cloudflare R2 · Tailwind CSS 4 · Three.js + React Three Fiber (3D opening, loaded only after the tap) · Zod · Vitest · GitHub Actions.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything works without keys in M0
npm run dev                  # http://localhost:3000 -> redirects to /fr or /ar
```

Try a demo invitation: http://localhost:3000/demo-lagune (any template slug works: `demo-olivier`, `demo-arche`, `demo-nuit-d-ete`, `demo-sidi-bou-said`…). Add `?lang=ar` for Arabic.

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript (run `npx next typegen` once first) |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Next.js production build |
| `npm run preview` | Build with OpenNext and run the real Worker locally (wrangler) |
| `npm run deploy` | Build and deploy to Cloudflare (needs `wrangler login`) |

## Routes

| URL | What |
|---|---|
| `/` | Redirects to `/fr` or `/ar` from the browser language |
| `/fr`, `/ar` | Home |
| `/fr/modeles`, `/ar/modeles` | Template catalogue (28 light templates, 4 groups, 12 launch; corporate ones "coming soon") |
| `/<slug>` | Public invitation (rewritten by `src/proxy.ts` to `/i/<slug>`), `noindex` |
| `/<slug>/g/<code>` | Personal guest link (V2) |
| `/fr/creer` | Invitation editor (works without an account; `?modele=<code>&type=<event>`) |
| `/fr/connexion` | Sign in (email code or Google) |
| `/fr/compte` | My space: invitations, favourites, profile (export, delete account) |
| `/fr/compte/invitations/<id>` | Editor for a saved invitation |
| `/fr/tarifs` | Pricing (plans, launch offer, sample printable card) |
| `/fr/compte/invitations/<id>/paiement` | Checkout: plan, promo code, total (also upgrades) |
| `/fr/compte/commandes`, `/fr/compte/commandes/BAB-xxxx` | Orders: payment instructions, proof upload, receipt |
| `/fr/compte/invitations/<id>/carte` | Printable card (PDF A5 + PNG) and share kit |
| `/fr/admin/commandes` | Back-office: confirm or reject payments (admins only, 404 for others) |
| `/auth/callback` | Supabase auth callback |
| `/api/v/<slug>` | Tiny version number polled every 10 s by open invitations |

Reserved words that can never be slugs are in `src/lib/slug.ts`.

## Layout

```
src/
  app/[locale]/      site pages in FR and AR (root layout sets lang and dir)
  app/i/[slug]/      invitation renderer (own root layout, no site chrome)
  app/api/           route handlers
  components/        site and invitation components
  scenes/            opening animations: door-3d (R3F), fallback-2d (SVG/CSS)
  lib/content/       Zod schemas per event type (wedding, engagement, birthday)
  lib/templates/     catalogue (generated from the design data), palettes, themes
  lib/payments/      PaymentProvider interface, ManualProvider, order state machine
  lib/email/         EmailProvider (Resend, Brevo, console)
  lib/invitations/   demo data, store, change summary for the "Updated" banner
  messages/          fr.json, ar.json
supabase/            migrations (schema + RLS) and seed data
public/brand         logo kit (logo A "Bab mahloul")
public/templates     animated SVG scenes, one per template and palette (generated, see below)
public/templates-hq  HQ illustrations (Gemini renders), used instead of the SVG scene when present
```

### Adding HQ illustrations

Name each render `CODE_palette.png` (for example `W1_1.png`), put them in one folder, then run:

```
node scripts/import-hq.mjs <folder>
node scripts/gen-templates.mjs
```

Each image is cropped and resized to 1170x2532 WebP in `public/templates-hq/<CODE>/palette-<n>.webp`.

## Accounts still to create (all free)

1. Supabase (created 2026-12-02, free plan):
   - `babna-dev` (eu-west-1, Ireland): https://noenxzjczabyagboasne.supabase.co. Its URL and publishable key are in the committed `.env.development`, so `npm run dev` uses it.
   - `babna-prod` (eu-west-2, London): https://hxwzmilckzqgghgazzrl.supabase.co, publishable key `sb_publishable_zTFHHA_FvFD8W5KxFVW6KQ_1P1fgHCV`. These two go in the Cloudflare Worker variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` once Cloudflare is connected.
   - Database setup of a new project: open SQL Editor > New query, paste the whole of `supabase/setup-all.sql`, Run. It runs every migration and seed in one transaction. Regenerate it after a migration or catalogue change with `node scripts/gen-setup-sql.mjs` (a test fails if it is stale). For a project that is already set up, run only the new migration file, then `supabase/seed-templates.sql` (safe to run again).
   - Auth: Email is on by default and sends a magic link; the app accepts the link (via `/auth/callback`, opened in the same browser) and a 6-digit code. Add `<site>/auth/callback` (and `http://localhost:3000/auth/callback` on dev) under Authentication > URL Configuration. Google sign-in comes later.
   - Supabase's free built-in email reaches only project team members, a few messages per hour, and its templates are locked. Next: custom SMTP (Gmail `contact.babna@gmail.com` with an app password now, Resend or Brevo on `babna.tn` later), then paste `supabase/email-templates/magic-link.html` into the Magic Link template to add the code.
   - Secret keys (`sb_secret_...`, used as `SUPABASE_SERVICE_ROLE_KEY` for account deletion) go only in the Cloudflare dashboard as an encrypted secret, and in your own `.env.local` if you need them locally. Never in chat, GitHub or a committed file.
   - The catalogue, scenes and seed are generated: `node scripts/gen-templates.mjs && node --experimental-strip-types scripts/gen-template-seed.mjs && node scripts/gen-setup-sql.mjs`.
2. Cloudflare: Workers, R2 bucket `babna-media` and `babna-backups`, Turnstile.
3. Google OAuth client (sign in with Google), Resend (email) once `babna.tn` exists.

To make someone an admin, run in the Supabase SQL editor: `update profiles set role = 'admin' where user_id = (select id from auth.users where email = '...');`

Payment details shown to customers come from `PAYMENT_FLOUCI_NUMBER`, `PAYMENT_D17_NUMBER` and `PAYMENT_RIB` (Cloudflare env), with the account holder name in `PAYMENT_RIB_HOLDER`.

Never paste keys in chat or commit them. Put them in GitHub secrets, the Cloudflare dashboard, or `.env.local`.
