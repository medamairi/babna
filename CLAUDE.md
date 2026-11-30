# Babna repository instructions

@AGENTS.md

- The specification in `docs/specification.md` is the single source of truth. Product decisions are in its section 2; engineering choices go in `docs/decisions.md`.
- Only 100% free tools and free tiers (plus Claude and Gemini). Never add a paid service or a dependency that needs one.
- Numbers always use Western digits (0-9), also in Arabic: format dates, times, prices and counters with `formatDate`/`formatNumber`/`intlLocale` from `src/lib/i18n/config.ts`, never `ar` alone. Write digits in `ar.json` as 0-9.
- Every UI string goes in `src/messages/fr.json` and `src/messages/ar.json` (same keys). Use CSS logical properties (`ms-`, `me-`, `ps-`, `start-`) so Arabic RTL works.
- Templates follow the modern cool-colour catalogue v2 (21 templates, 9 launch). Do not reintroduce heritage tile, carpet or pottery patterns or warm terracotta palettes.
- The invitation page is sacred: keep Three.js and other heavy code out of its first load (dynamic import after the tap), keep it `noindex`.
- Payments: only the server (admin confirmation or a verified webhook) can mark an order paid.
- Before pushing: `npx next typegen && npm run typecheck && npm run lint && npm test && npm run build`.
- Work on branches and open pull requests; `main` deploys to staging once Cloudflare is connected.
