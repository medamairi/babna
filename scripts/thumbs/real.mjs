/**
 * Catalogue thumbnails of the photographic templates (Dec 13 2026): SG25 Velours (closed velvet envelope) and
 * SG26 Cadre de musée (gilt frame with the sample photo), one per palette, without text, hint or buttons.
 * Needs the dev server: npx next dev -p 3000, then node scripts/thumbs/real.mjs
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
// Playwright is installed globally in the dev container, not as a project dependency.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3000";
const ONLY = process.argv.slice(2);
const TEMPLATES = [
  { code: "SG25", slug: "velours", palettes: 1 },
  { code: "SG26", slug: "cadre-de-musee", palettes: 1 },
  { code: "SG27", slug: "marbre-et-or", palettes: 1 },
  { code: "SG28", slug: "cote-italienne", palettes: 1 },
  { code: "SG29", slug: "porcelaine-bleue", palettes: 1 },
  { code: "SG30", slug: "boheme", palettes: 1 },
  { code: "SG31", slug: "jardin-sous-verre", palettes: 1 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const t of TEMPLATES.filter((x) => !ONLY.length || ONLY.includes(x.code))) {
  mkdirSync(`public/templates-hq/${t.code}`, { recursive: true });
  for (let i = 1; i <= t.palettes; i++) {
    await page.goto(`${BASE}/demo-${t.slug}?palette=${i}`, { waitUntil: "networkidle" });
    await page.addStyleTag({
      content: "nextjs-portal{display:none!important} [class*='gateTop'],[class*='gateHint'],[class*='langs'],header > a{visibility:hidden!important}",
    });
    await page.waitForTimeout(1200);
    await sharp(await page.screenshot()).webp({ quality: 86 }).toFile(`public/templates-hq/${t.code}/palette-${i}.webp`);
    console.log(t.code, i);
  }
}
await browser.close();
