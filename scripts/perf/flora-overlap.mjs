/**
 * Flowers over content (Dec 19 2026): Mohamed found flowers hiding the calendar. This opens every Signature demo
 * (every palette, French and Arabic) at phone and desktop widths, takes the page once with its flowers and once
 * without, and counts, inside each block of content (calendar grid, countdown, titles, text, buttons, programme),
 * the pixels the flowers change. Anything over the threshold is printed as an overlap.
 * Needs the dev server: npx next dev -p 3000, then
 *   node scripts/perf/flora-overlap.mjs [SG1 SG14 ...]      (WIDTHS=360,390 to pick widths, PALETTES=1 for one)
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:3000";
const ONLY = process.argv.slice(2);
const WIDTHS = (process.env.WIDTHS ?? "360,390,430,1280").split(",").map(Number);
const MAX_PAL = Number(process.env.PALETTES ?? 99);
const LANGS = (process.env.LANGS ?? "fr,ar").split(",");
/** Share of a text run's pixels a flower may touch. */
const LIMIT = Number(process.env.LIMIT ?? 0.02);
const TEMPLATES = JSON.parse(readFileSync(new URL("../thumbs/gallery-list.json", import.meta.url), "utf8"));

const STILL = `*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
nextjs-portal{display:none!important}[data-rv]{opacity:1!important;transform:none!important}
[data-idle] [aria-hidden="true"],[data-idle] img[alt=""]{visibility:visible!important}`;
const NO_FLORA = `html body [class*='flora'] img[alt][src],html body img[class*='vineBud'][alt][src],html body img[class*='vineStem'][alt][src]{visibility:hidden!important}`;


const browser = await chromium.launch();
let bad = 0;
for (const t of TEMPLATES.filter((x) => !ONLY.length || ONLY.includes(x.code))) {
  for (let pal = 1; pal <= Math.min(t.palettes, MAX_PAL); pal++) {
    for (const lang of LANGS) {
      for (const w of WIDTHS) {
        const page = await browser.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
        // a still clock: the countdown must not tick between the two pictures
        await page.clock.setFixedTime(new Date("2026-12-19T12:00:00Z"));
        await page.goto(`${BASE}/demo-${t.slug}?palette=${pal}&lang=${lang}&gate=none`, { waitUntil: "networkidle" });
        await page.addStyleTag({ content: STILL });
        // let lazy flowers load: walk down the page once
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < h; y += 700) {
          await page.evaluate((yy) => window.scrollTo(0, yy), y);
          await page.waitForTimeout(60);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
        await page.waitForTimeout(400);
        const blocks = await page.evaluate(() => {
          const out = [];
          const cls = (e) => (typeof e.className === "string" ? e.className.split(" ").pop().split("__").pop() : "");
          const skip = (el) => el.closest("[class*='flora'],[class*='gate'],[class*='langSwitch'],.sr-only,nextjs-portal,script,style");
          const add = (el, r, what) => {
            if (r.width < 3 || r.height < 3) return;
            const sec = el.closest("section,header,footer");
            out.push({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, what,
              sec: sec ? cls(sec) || sec.tagName.toLowerCase() : "" });
          };
          // every run of visible text, measured on its glyphs
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const el = n.parentElement;
            if (!el || !n.textContent.trim() || skip(el)) continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === "hidden" || cs.opacity === "0") continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            for (const r of range.getClientRects()) add(el, r, `${el.tagName.toLowerCase()}.${cls(el)} "${n.textContent.trim().slice(0, 24)}"`);
          }
          // and the things that are not text: photos, maps, form fields, the day's heart
          for (const el of document.querySelectorAll("figure img, iframe, input, textarea, select, [class*='on'] > svg")) {
            if (skip(el)) continue;
            add(el, el.getBoundingClientRect(), `${el.tagName.toLowerCase()}.${cls(el)}`);
          }
          return out;
        });
        const shot = async () => sharp(await page.screenshot({ fullPage: true })).raw().toBuffer({ resolveWithObject: true });
        const a = await shot();
        await page.addStyleTag({ content: NO_FLORA });
        await page.waitForTimeout(150);
        const b = await shot();
        const { width: W, height: H, channels: C } = a.info;
        const hits = [];
        for (const bl of blocks) {
          const x0 = Math.max(0, Math.floor(bl.x)), y0 = Math.max(0, Math.floor(bl.y));
          const x1 = Math.min(W, Math.ceil(bl.x + bl.w)), y1 = Math.min(H, Math.ceil(bl.y + bl.h));
          let n = 0, tot = 0;
          for (let y = y0; y < y1; y++)
            for (let x = x0; x < x1; x++) {
              const i = (y * W + x) * C;
              tot++;
              const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
              if (d > 40) n++;
            }
          if (tot && n / tot > LIMIT) hits.push(`${bl.sec} ${bl.what} ${Math.round((100 * n) / tot)}% @y${Math.round(bl.y)}`);
        }
        if (hits.length) {
          bad++;
          console.log(`✗ ${t.code} ${t.slug} p${pal} ${lang} ${w}px`);
          for (const h of [...new Set(hits)]) console.log("   ", h);
        } else console.log(`✓ ${t.code} p${pal} ${lang} ${w}px`);
        await page.close();
      }
    }
  }
}
await browser.close();
console.log(bad ? `${bad} pages with flowers over content` : "no overlaps");
process.exitCode = bad ? 1 : 0;
