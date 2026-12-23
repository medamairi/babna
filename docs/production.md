# Production on babna.tn

Two Workers, one repository:

| | Staging | Production |
|---|---|---|
| Worker | `babna` | `babna-prod` (wrangler env `prod`) |
| Address | https://babna.contact-babna.workers.dev | https://babna.tn (www redirects to it) |
| Built from | `main`, on every merge | `production`, on every release |
| Database | Supabase babna-dev | Supabase babna-prod (`hxwzmilckzqgghgazzrl`, eu-west-2) |
| Search engines | `noindex` (any host but babna.tn) | indexed (invitation pages stay `noindex`) |

A release moves `production` forward to `main`: **Actions > Release to production > Run workflow**. It refuses to go backwards. To roll back, use Cloudflare > babna-prod > Deployments > roll back to an earlier version.

## Create the babna-prod Worker (once)

Cloudflare (account contact.babna@gmail.com) > **Workers & Pages > Create > Import a repository** > medamairi/babna:

- Project name: `babna-prod` (exactly: Workers Builds matches it to the env `prod` in `wrangler.jsonc`)
- Production branch: `production` (run the release workflow once first so the branch exists)
- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx opennextjs-cloudflare deploy --env prod`
- Non-production branch builds: **off** (pull request previews stay on the staging Worker)
- Build variables (baked into the pages at build time):
  - `NEXT_PUBLIC_SUPABASE_URL` = `https://hxwzmilckzqgghgazzrl.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = babna-prod publishable key (`sb_publishable_...`)
  - `NEXT_PUBLIC_SITE_URL` = `https://babna.tn`
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = optional

Runtime variables and secrets (Settings > Variables and Secrets): the same names as staging, with production values. Secrets must be type **Secret**: `SUPABASE_SERVICE_ROLE_KEY`, `RSVP_SECRET`, `PAYMENT_RIB`, `PAYMENT_RIB_HOLDER`, `PAYMENT_FLOUCI_NUMBER`, `PAYMENT_D17_NUMBER`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`. Text: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `EMAIL_PROVIDER=resend`, `EMAIL_FROM`, `ADMIN_ALERT_EMAIL`, `ADMIN_WHATSAPP`, `CONTACT_MESSENGER`. `keep_vars` in `wrangler.jsonc` keeps them across deploys.

## Domain

babna.tn's DNS is on Cloudflare (free plan); OVH keeps the registration and the Zimbra mailbox (its MX/SPF records stay in Cloudflare DNS). After the first successful deploy: babna-prod > **Settings > Domains & Routes > Add > Custom domain**: `babna.tn`, then again `www.babna.tn`.

## Supabase babna-prod

- New project: run `supabase/setup-all.sql`. Existing project: run only the migrations it lacks, then `supabase/seed-templates.sql`.
- Authentication > URL Configuration: Site URL `https://babna.tn`; redirect URLs `https://babna.tn/auth/callback`, `https://www.babna.tn/auth/callback`.
- Custom SMTP (Resend): host `smtp.resend.com`, port 465, user `resend`, password = Resend API key, sender `bonjour@babna.tn`. Then paste `supabase/email-templates/magic-link.html` into the Magic Link template.

## GitHub secrets

`SUPABASE_PROD_URL` and `SUPABASE_PROD_ANON_KEY` let the keep-alive workflow ping babna-prod every day (the free plan pauses a project after 7 idle days). `SUPABASE_URL`/`SUPABASE_ANON_KEY` keep pinging babna-dev.

## Film of the opening (`GITHUB_VIDEO_TOKEN`)

The site starts the filming job on GitHub with a key that can do only that. GitHub > Settings > Developer settings > **Fine-grained tokens > Generate new token**: name `babna-video`, longest expiry offered, repository access **Only select repositories > babna**, permission **Actions: Read and write**, nothing else. Save it as a runtime **Secret** named `GITHUB_VIDEO_TOKEN` on the Workers `babna` and `babna-prod`. Renew it before it expires, or new films stop (customers then see "La vidéo n'a pas pu être créée").

The option also needs the migration `20261222200000_opening_video.sql` in each database, and the workflow file on `main`. `20261223210000_sell_opening_video.sql` puts it on sale at checkout.
