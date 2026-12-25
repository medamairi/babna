/**
 * Gallery thumbnails (Dec 16 2026): every template the catalogue offers, every palette, two 3:4 pictures taken
 * from its live demo page so the catalogue always shows the template as it looks today:
 *   public/thumbs/<code>/cover-<n>.webp            the closed opening (door, envelope, frame...), no hint or buttons
 *   public/thumbs/<code>/inside-<lang>-<n>.webp    the opened invitation, centred on the names
 * Pages are laid out in a 3:4 window (420x560) so nothing important is cropped away.
 * Run after any template change. Needs the dev server: npx next dev -p 3000, then
 *   node scripts/thumbs/gallery.mjs [SG1 SG14 ...]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
// Playwright is installed globally in the dev container, not as a project dependency.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3000";
const ONLY = process.argv.slice(2);
const OUT_W = 600;
const OUT_H = 800;
// The page is laid out in a 3:4 window, so corner flowers and centred objects land inside the picture.
const VW = 420;
const VH = 560;

/** List written by `npx tsx scripts/thumbs/list.ts` (code, slug, palettes, cover centre). */
const TEMPLATES = JSON.parse(readFileSync(new URL("./gallery-list.json", import.meta.url), "utf8"));

const HIDE = `nextjs-portal{display:none!important}
[class*='gateTop'],[class*='gateHint'],[class*='langs'],[class*='palPlaque'],header > a{visibility:hidden!important}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1.5 });

async function save(buf, file) {
  await sharp(buf).resize(OUT_W, OUT_H).webp({ quality: 82 }).toFile(file);
}

for (const t of TEMPLATES.filter((x) => !ONLY.length || ONLY.includes(x.code))) {
  const dir = `public/thumbs/${t.code}`;
  mkdirSync(dir, { recursive: true });
  for (let i = 1; i <= t.palettes; i++) {
    // 1. cover: the closed opening, centred where the object sits
    await page.goto(`${BASE}/demo-${t.slug}?palette=${i}&lang=fr`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(t.coverWait ?? 4000);
    await save(await page.screenshot(), `${dir}/cover-${i}.webp`);

    // 2. inside, per language: the opened page centred on the biggest title (the names, or the event name)
    for (const lang of ["fr", "ar"]) {
      await page.goto(`${BASE}/demo-${t.slug}?palette=${i}&lang=${lang}`, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: HIDE + "*{scroll-behavior:auto!important}" });
      await page.waitForTimeout(2500);
      // open it as a guest would: tap the object in the middle, then let the opening play
      await page.mouse.click(VW / 2, VH / 2);
      await page.waitForTimeout(t.openWait ?? 10000);
      const y = await page.evaluate(() => {
        // À la plume writes its words on a canvas: its first screen is the picture
        if (document.querySelector("[class*='penHero']")) return 0;
        let best = null;
        let size = 0;
        for (const el of document.querySelectorAll("h1,h2,h3,p,span,div")) {
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
          const r = el.getBoundingClientRect();
          if (!r.height || r.top + scrollY > 2600) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs > size + 0.5) {
            size = fs;
            best = el;
          }
        }
        // the group of names with the line around them: centre on the title's parent block
        const block = best?.closest("header,section,[class*='names'],[class*='hero']") ?? best;
        const r = (best ?? document.body).getBoundingClientRect();
        const b = block.getBoundingClientRect();
        const mid = b.height < 700 ? b.top + b.height / 2 : r.top + r.height / 2;
        return mid + scrollY;
      });
      const scrollTo = Math.max(0, Math.round(y - VH / 2));
      await page.evaluate((s) => window.scrollTo(0, s), scrollTo);
      await page.waitForTimeout(t.insideWait ?? 2600); // reveal animations of that section finish
      await save(await page.screenshot(), `${dir}/inside-${lang}-${i}.webp`);
    }
    console.log(t.code, i);
  }
}
await browser.close();
