/**
 * Loading speed of the site on a mid-range phone on 4G (Dec 22 2026). Chromium emulates an iPhone 13 with a CPU
 * slowed down 4 times and Lighthouse's "slow 4G" network (1.6 Mbit/s, 150 ms), and opens each page with an empty
 * cache. One JSON line per page: first text (fcp), main picture (lcp), layout jumps (cls), time the phone is stuck
 * (tbt), weight per kind of file, failed files and console errors.
 *
 *   node scripts/perf/speed.mjs [base-url] /fr /fr/modeles /demo-palais ...
 *   node scripts/perf/speed.mjs [base-url] --demos        every published demo
 * Base URL defaults to staging. RUNS=3 keeps the median of 3 loads; PARALLEL=2 loads two pages at once.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");

const args = process.argv.slice(2);
const BASE = args[0]?.startsWith("http") ? args.shift() : "https://babna.contact-babna.workers.dev";
const RUNS = Number(process.env.RUNS ?? 1);
const PARALLEL = Number(process.env.PARALLEL ?? 2);

let paths = args.filter((a) => a.startsWith("/"));
if (args.includes("--demos")) {
  const list = JSON.parse(readFileSync(new URL("../thumbs/gallery-list.json", import.meta.url), "utf8"));
  paths = paths.concat([...new Set(list.map((t) => `/demo-${t.slug}`))]);
}

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

async function load(browser, path) {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const bytes = {};
  const types = new Map();
  const failed = [];
  cdp.on("Network.responseReceived", (e) => {
    types.set(e.requestId, e.type);
    if (e.response.status >= 400) failed.push(`${e.response.status} ${e.response.url.replace(BASE, "")}`);
  });
  cdp.on("Network.loadingFinished", (e) => {
    const type = types.get(e.requestId) ?? "Other";
    bytes[type] = (bytes[type] ?? 0) + e.encodedDataLength;
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
  await page.addInitScript(() => {
    window.__m = { cls: 0, tbt: 0, lcp: 0, el: "" };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__m.lcp = e.startTime;
        window.__m.el = (e.url || e.element?.tagName || "").split("/").pop();
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50);
    }).observe({ type: "longtask", buffered: true });
  });
  try {
    await page.goto(BASE + path, { waitUntil: "load", timeout: 90_000 });
    await page.waitForTimeout(2500);
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const fcp = performance.getEntriesByName("first-contentful-paint")[0];
      return { ...window.__m, ttfb: nav.responseStart, load: nav.loadEventEnd, fcp: fcp?.startTime ?? 0 };
    });
    return { ...m, bytes, failed, errors };
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const queue = [...paths];
async function worker() {
  for (let path = queue.shift(); path; path = queue.shift()) {
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await load(browser, path));
      const ms = (k) => Math.round(median(runs.map((r) => r[k])));
      const last = runs.at(-1);
      const kb = Object.fromEntries(Object.entries(last.bytes).map(([k, v]) => [k, Math.round(v / 1024)]));
      console.log(
        JSON.stringify({
          path,
          ttfb: ms("ttfb"),
          fcp: ms("fcp"),
          lcp: ms("lcp"),
          lcpEl: last.el,
          cls: Number(median(runs.map((r) => r.cls)).toFixed(3)),
          tbt: ms("tbt"),
          load: ms("load"),
          totalKb: Object.values(kb).reduce((a, b) => a + b, 0),
          kb,
          failed: [...new Set(runs.flatMap((r) => r.failed))],
          errors: [...new Set(runs.flatMap((r) => r.errors))],
        }),
      );
    } catch (e) {
      console.log(JSON.stringify({ path, error: String(e).slice(0, 200) }));
    }
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));
await browser.close();
