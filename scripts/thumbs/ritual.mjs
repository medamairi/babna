/**
 * Catalogue thumbnails of the ritual templates (Dec 10 2026): SG18 Fil d'or (the gold-line door), SG19 Sendouk
 * (first frame of the Blender film), SG20 Nuit du henné (no opening: the top of the page) and SG21 Hikayetna (the
 * closed book between candles), one per palette, centred in the 3:4 crop the catalogue shows. Needs the dev server: npx next dev -p 3000, then node scripts/thumbs/ritual.mjs
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
// Playwright is installed globally in the dev container, not as a project dependency.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3000";
const W = 780;
const H = 1688;
const CROP_CENTRE = 714; // middle of y 194..1234
const ONLY = process.argv.slice(2);
const TEMPLATES = [
  { code: "SG18", slug: "fil-dor", art: "[class*='stage'][data-kind='trace'] > div", palettes: 3 },
  { code: "SG19", slug: "sendouk", art: null, palettes: 3 },
  { code: "SG20", slug: "nuit-du-henne", art: null, palettes: 3 },
  { code: "SG21", slug: "hikayetna", art: "[class*='stage'][data-kind='book'] > div:nth-child(2)", palettes: 3 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const t of TEMPLATES.filter((x) => !ONLY.length || ONLY.includes(x.code))) {
  mkdirSync(`public/templates-hq/${t.code}`, { recursive: true });
  for (let i = 1; i <= t.palettes; i++) {
    await page.goto(`${BASE}/demo-${t.slug}?palette=${i}`, { waitUntil: "networkidle" });
    // only the object and its flowers: no text, hint, language buttons or dev badge
    await page.addStyleTag({
      content: "nextjs-portal{display:none!important} [class*='gateTop'],[class*='gateHint'],[class*='langs'],[class*='palPlaque'],header > a{visibility:hidden!important}",
    });
    await page.waitForTimeout(4600); // the gold line finishes drawing
    const box = t.art ? await page.locator(t.art).first().boundingBox() : null;
    const shot = await page.screenshot();
    const centre = box ? Math.round((box.y + box.height / 2) * 2) : CROP_CENTRE;
    const shift = Math.max(0, centre - CROP_CENTRE);
    const paper = await page.evaluate(() =>
      getComputedStyle(document.querySelector("[data-tone]")).getPropertyValue("--sg-paper").trim(),
    );
    await sharp({ create: { width: W, height: H, channels: 3, background: paper } })
      .composite([{ input: await sharp(shot).extract({ left: 0, top: shift, width: W, height: H - shift }).toBuffer(), top: 0, left: 0 }])
      .webp({ quality: 86 })
      .toFile(`public/templates-hq/${t.code}/palette-${i}.webp`);
    console.log(t.code, i, "shift", shift);
  }
}
await browser.close();
