/**
 * Estimates how much compositing memory each invitation template needs on an iPhone (Dec 19 2026, after the
 * "A problem repeatedly occurred" crash on Souffle les bougies). Chromium emulates an iPhone 13 (3x screen), loads
 * each demo, and adds up the composited layers (width x height x 9 x 4 bytes) on the cover, in the middle of the opening, after it and
 * after scrolling to the bottom; it also counts the endless animations. Safari is not available here, so the numbers
 * are an estimate to compare templates and versions, not Safari's own figure.
 *
 *   node scripts/perf/iphone-memory.mjs [base-url] demo-souffle-les-bougies demo-sidi-bou ...
 * Base URL defaults to staging. Each result is one JSON line. Keep a template's cover under ~180 MB here.
 */
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");

const args = process.argv.slice(2);
const BASE = args[0]?.startsWith("http") ? args.shift() : "https://babna.contact-babna.workers.dev";

async function tapGate(page) {
  const buttons = page.locator('[data-state="closed"] button');
  let best = null;
  let area = 0;
  for (let i = 0; i < (await buttons.count()); i++) {
    const b = buttons.nth(i);
    const box = await b.boundingBox();
    const label = `${(await b.getAttribute("aria-label")) ?? ""} ${await b.innerText()}`;
    if (box && box.width * box.height > area && !/passer|skip|fran|عرب/i.test(label)) {
      area = box.width * box.height;
      best = box;
    }
  }
  if (best) await page.mouse.click(best.x + best.width / 2, best.y + best.height / 2);
}

(async () => {
  const browser = await chromium.launch();
  for (const slug of args) {
    const context = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    let layers = [];
    cdp.on("LayerTree.layerTreeDidChange", (e) => {
      if (e.layers) layers = e.layers;
    });
    const measure = async (label) => {
      await cdp.send("LayerTree.disable");
      await cdp.send("LayerTree.enable");
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(600);
      const drawn = layers.filter((l) => l.drawsContent);
      const mb = drawn.reduce((s, l) => s + (l.width * l.height * 9 * 4) / 1e6, 0);
      const anim = await page.evaluate(() => {
        const running = document.getAnimations().filter((a) => a.playState === "running");
        return {
          animations: running.length,
          endless: running.filter((a) => a.effect?.getTiming().iterations === Infinity).length,
          height: document.documentElement.scrollHeight,
        };
      });
      console.log(JSON.stringify({ slug, label, layers: drawn.length, layerMB: Math.round(mb), ...anim }));
    };
    try {
      await page.goto(`${BASE}/${slug}`, { waitUntil: "networkidle", timeout: 60000 });
      await measure("cover");
      await tapGate(page);
      // mid-opening is often the peak (flaps, light and scene all on screen)
      await page.waitForTimeout(2500);
      await measure("opening");
      await page.waitForTimeout(9000);
      await measure("opened");
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 700) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await page.waitForTimeout(250);
      }
      await page.waitForTimeout(1500);
      await measure("scrolled");
    } catch (e) {
      console.log(JSON.stringify({ slug, error: String(e).slice(0, 200) }));
    }
    await context.close();
  }
  await browser.close();
})();
