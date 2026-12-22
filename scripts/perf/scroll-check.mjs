/**
 * Scroll glitches (Dec 22 2026, iPhone recording of Palais: blank gaps where papers should be, papers without their
 * text). Opens every template in a real WebKit engine (WebKitGTK, the engine family of iPhone Safari; it is not iOS
 * itself) at 390x844 and reports, per page:
 *   gap    tallest part of the screen (px) left blank because content on it is still hidden, stopping every 120 px
 *   flick  the same while the page is flicked at ~2400 px/s
 *   jump   px the page height changes while scrolling (late images pushing the content)
 *   move   px any block of the page shifts from its place while scrolling (shaking). Safari's address bar does not
 *          exist here: also keep dvh out of the page (only the full-screen openings may use it)
 *   blur   blocks carrying a blur filter while hidden (each one is an extra layer to rasterise on a phone)
 * Needs: apt-get install webkit2gtk-driver xvfb python3-gi gir1.2-webkit2-4.1; the site on BASE; then
 *   node scripts/perf/scroll-check.mjs [SG13 ...]      (LANGS=fr,ar  JOBS=3  SHOTS=dir  EXTRA=lune-doree,...)
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE ?? "http://localhost:3000";
const LANGS = (process.env.LANGS ?? "fr,ar").split(",");
const JOBS = Number(process.env.JOBS ?? 3);
const SHOTS = process.env.SHOTS;
/** A gap up to this many px is the few px an item slides in from, not a glitch. */
const LIMIT = Number(process.env.LIMIT ?? 40);
const ONLY = process.argv.slice(2);
const all = JSON.parse(readFileSync(new URL("../thumbs/gallery-list.json", import.meta.url), "utf8"));
const extra = (process.env.EXTRA ?? "").split(",").filter(Boolean).map((slug) => ({ code: "old", slug }));
const pages = [...all.filter((t) => !ONLY.length || ONLY.includes(t.code)), ...extra].flatMap((t) =>
  LANGS.map((lang) => ({ ...t, lang })),
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

/** Runs in the page: the tallest hidden block on the screen now. Only text and papers count, not decoration. */
const PROBE = `window.__probe = () => {
  let worst = 0, what = "", blur = 0;
  const h = innerHeight;
  for (const n of document.querySelectorAll("[data-motion] [data-rv]")) {
    if (n.closest("[aria-hidden=true]")) continue;
    const r = n.getBoundingClientRect();
    const cs = getComputedStyle(n);
    const on = Math.min(r.bottom, h) - Math.max(r.top, 0);
    if (on <= 0) continue;
    if (cs.filter.includes("blur")) blur++;
    if (Number(cs.opacity) < 0.5 && on > worst) {
      worst = on;
      what = n.tagName.toLowerCase() + " " + (n.querySelector("h1,h2")?.textContent || n.textContent).trim().slice(0, 28);
    }
  }
  return { worst: Math.round(worst), what, blur };
};`;

const STEPS = `const done = arguments[arguments.length - 1];
(async () => {
  const raf = () => new Promise((r) => requestAnimationFrame(r));
  const H = () => document.documentElement.scrollHeight - innerHeight;
  const spots = new Map();
  const out = { gap: 0, at: 0, what: "", flick: 0, blur: 0, jump: 0, move: 0, mover: "" };
  // a flick first, on content no one has seen yet
  let y = 0, last = performance.now(); const h0 = document.documentElement.scrollHeight;
  if (arguments0 === "flick") {
    while (y < H()) {
      const now = await raf(); y += Math.min(120, Math.max(0, now - last) * 2.4); last = now;
      scrollTo({ top: y, behavior: "instant" });
      const p = __probe(); if (p.worst > out.flick) out.flick = p.worst; out.blur = Math.max(out.blur, p.blur);
    }
  } else {
    // stopping at every step long enough for what will show to have started to show
    for (y = 0; y < H(); y += 120) {
      scrollTo({ top: y, behavior: "instant" }); await raf(); await raf();
      let p = __probe();
      if (p.worst > out.gap && p.worst > 40) { await new Promise((r) => setTimeout(r, 900)); p = __probe(); }
      for (const n of document.querySelectorAll("[data-motion] :is(section, footer, h2, p, form, li, button, a, strong, img)")) {
        const r = n.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight || !r.width) continue;
        // a picture that animates forever is shaking too, whatever its size
        if (n.tagName === "IMG" && n.getAnimations().some((a) => a.effect.getTiming().iterations === Infinity))
          Object.assign(out, { move: 99, mover: "endless " + n.src.split("/").pop() });
        const x = r.left + r.width / 2, at = r.top + r.height / 2 + scrollY, was = spots.get(n) ?? [x, at];
        spots.set(n, was);
        const m = Math.round(Math.hypot(x - was[0], at - was[1]));
        if (m > out.move) Object.assign(out, { move: m, mover: n.tagName.toLowerCase() + " " + n.textContent.trim().slice(0, 24) + (n.src ? n.src.split("/").pop() : "") });
      }
      if (p.worst > out.gap) Object.assign(out, { gap: p.worst, at: y, what: p.what });
    }
  }
  out.jump = document.documentElement.scrollHeight - h0;
  return out;
})().then(done, (e) => done({ error: String(e) }));`;

async function worker(id, results) {
  const port = 4600 + id;
  const env = { ...process.env, DISPLAY: `:${90 + id}`, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: "1" };
  const x = spawn("Xvfb", [env.DISPLAY, "-screen", "0", "800x1000x24"], { stdio: "ignore" });
  await sleep(700);
  const drv = spawn("WebKitWebDriver", [`--port=${port}`], { env, stdio: "ignore" });
  await sleep(700);
  const call = async (method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body) });
    const { value } = await r.json();
    if (value?.error) throw new Error(`${value.error}: ${value.message}`);
    return value;
  };
  const binary = fileURLToPath(new URL("./webkit-phone.py", import.meta.url));
  try {
    const { sessionId } = await call("POST", "/session", {
      capabilities: { alwaysMatch: { "webkitgtk:browserOptions": { binary, args: [] } } },
    });
    const s = `/session/${sessionId}`;
    await call("POST", `${s}/timeouts`, { script: 120000, pageLoad: 60000 });
    const js = (script, args = []) => call("POST", `${s}/execute/sync`, { script, args });
    const run = (mode) => call("POST", `${s}/execute/async`, { script: STEPS.replace("arguments0", JSON.stringify(mode)), args: [] });
    for (let p = pages.shift(); p; p = pages.shift()) {
      const url = `${BASE}/demo-${p.slug}?lang=${p.lang}&gate=none`;
      const open = async () => {
        await call("POST", `${s}/url`, { url });
        await js(PROBE);
        await sleep(900);
      };
      const row = { code: p.code, slug: p.slug, lang: p.lang };
      try {
        await open();
        const f = await run("flick");
        await open();
        const g = await run("steps");
        Object.assign(row, g, { flick: f.flick, blur: f.blur, jump: Math.max(f.jump, g.jump), error: f.error ?? g.error });
        row.view = (await js("return [innerWidth, innerHeight]")).join("x");
        if (SHOTS) {
          await open();
          const stops = process.env.AT ? process.env.AT.split(",").map(Number) : [row.at];
          for (const y of stops) {
            await js("scrollTo({ top: arguments[0], behavior: 'instant' })", [y]);
            await sleep(1500);
            writeFileSync(`${SHOTS}/${p.code}-${p.lang}-${y}.png`, Buffer.from(await call("GET", `${s}/screenshot`), "base64"));
          }
        }
      } catch (e) {
        row.error = String(e).slice(0, 160);
      }
      results.push(row);
      const bad = row.error || row.gap > LIMIT || row.flick > LIMIT || Math.abs(row.jump) > 4 || row.move > 2;
      console.log(bad ? "BAD" : "ok ", JSON.stringify(row));
    }
    // the bare window never answers a close: it goes with its display below
  } finally {
    drv.kill();
    x.kill();
  }
}

const results = [];
await Promise.all(Array.from({ length: JOBS }, (_, i) => worker(i, results)));
const bad = results.filter((r) => r.error || r.gap > LIMIT || r.flick > LIMIT || Math.abs(r.jump) > 4 || r.move > 2);
console.log(`${results.length} pages, ${bad.length} with a glitch`);
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(results, null, 1));
process.exit(bad.length ? 1 : 0);
