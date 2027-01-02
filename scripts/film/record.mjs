/**
 * Films the opening of an invitation as a vertical MP4 (1080x1920, 30 images a second) for WhatsApp and Instagram status:
 * the closed opening, the opening itself, then the first page with the names. No music: the sound track is silent and the
 * customer adds a song in WhatsApp or Instagram.
 *
 *   node scripts/film/record.mjs <invitation url> <out.mp4>
 *   STILLS=0.5 node scripts/film/record.mjs <url> <folder>     (only a picture every 0.5 s, to check a template quickly)
 *
 * The page's clock is moved by hand (clock.js), so the film is smooth however slow the machine is. Needs ffmpeg and
 * Playwright with a Chromium: `.github/workflows/opening-video.yml` runs it with the Chrome of GitHub's machines.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");

const [url, out] = process.argv.slice(2);
if (!url || !out) throw new Error("usage: record.mjs <invitation url> <out.mp4>");
const STILLS = Number(process.env.STILLS ?? 0);
const FPS = 30;
const DT = 1000 / FPS;
/**
 * Seconds: the closed opening before the tap; the first screen once open; the slow scroll down to the names and the date
 * when the first screen does not show them (a verse, the families), and the names held at the end; the longest film.
 */
const BEFORE = 1.2;
const FIRST = 2.2;
const SCROLL = 3.5;
const LAST = 3.5;
const LONGEST = 29;

/** Buttons and hints mean nothing in a film. */
const HIDE = `nextjs-portal,[class*='langs'],[class*='gateHint'],[class*='skip'],[class*='langSwitch'],button[class*='seal'][data-bare],[data-dock],[class*='songDock']{visibility:hidden!important}
html{scrollbar-width:none}*{scroll-behavior:auto!important;caret-color:transparent!important}`;

/**
 * Pixels of the film for one of the page. Chromium is started with it, as well as the page: with the page's setting alone
 * it hands over pictures of 405x720, and the film is those enlarged, so soft.
 */
const SCALE = 1080 / 405;

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined, args: ["--hide-scrollbars", ...(STILLS ? [] : [`--force-device-scale-factor=${SCALE}`])] });
const work = mkdtempSync(join(tmpdir(), "film-"));
let encoder;
try {
  const page = await browser.newPage({
    viewport: { width: 405, height: 720 },
    deviceScaleFactor: STILLS ? 1 : SCALE,
    isMobile: true,
    hasTouch: true,
  });
  page.on("pageerror", (e) => console.error("[page]", e.message));
  await page.addInitScript({ path: new URL("./clock.js", import.meta.url).pathname });
  await openFilms(page);
  const res = await page.goto(url, { waitUntil: "load", timeout: 60000 });
  if (!res?.ok()) throw new Error(`the invitation answered ${res?.status()}`);
  await page.addStyleTag({ content: HIDE });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    // the whole page is fetched now, or its pictures would pop in during the film
    const imgs = [...document.images];
    imgs.forEach((i) => (i.loading = "eager"));
    await Promise.race([
      Promise.all(imgs.map((i) => i.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 20000)),
    ]);
    const films = [...document.querySelectorAll("video")];
    for (let n = 0; n < 200 && films.some((v) => v.readyState < 3 && !v.error); n++) await new Promise((r) => setTimeout(r, 100));
  });
  await page.waitForTimeout(1500);

  const cdp = await page.context().newCDPSession(page);
  if (STILLS) mkdirSync(out, { recursive: true });
  else encoder = encode(out);
  let frame = 0;
  const seconds = () => frame / FPS;
  const roll = async () => {
    await page.evaluate((ms) => window.__film.step(ms), DT);
    if (!STILLS || frame % Math.round(STILLS * FPS) === 0) {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93, optimizeForSpeed: true });
      const jpg = Buffer.from(data, "base64");
      if (STILLS) writeFileSync(join(out, `${String(frame).padStart(4, "0")}.jpg`), jpg);
      else if (!encoder.stdin.write(jpg)) await new Promise((r) => encoder.stdin.once("drain", r));
    }
    frame++;
  };
  const rollFor = async (s) => {
    for (const end = seconds() + s; seconds() < end - 1e-6; ) await roll();
  };
  // templates no longer sold open with another component: better no film than one where the envelope stays closed
  if (!(await page.evaluate(() => Boolean(document.querySelector("[data-kind][data-state]"))))) throw new Error("this template has no opening to film");
  const gate = () => page.evaluate(() => document.querySelector("[data-kind][data-state]")?.getAttribute("data-state") ?? "open");

  await page.evaluate(() => window.__film.arm());
  await roll();
  // an arrival before the tap (the bottle rolling on the beach) plays to its end first
  while (seconds() < 12 && (await page.evaluate(() => window.__film.rolling()))) await roll();
  const tapAt = seconds() + BEFORE;
  if ((await gate()) === "closed") {
    await rollFor(BEFORE);
    await page.evaluate(() => {
      const g = document.querySelector("[data-kind][data-state]");
      (g.querySelector("button[class*='seal'], button[class*='badge']") ?? g.querySelector("button")).click();
    });
    await roll();
    if ((await gate()) === "closed") throw new Error("the opening did not start");
    while ((await gate()) !== "open") {
      if (seconds() > LONGEST - 2) throw new Error("the opening did not end");
      await roll();
    }
  }
  const openedAt = seconds();
  await rollFor(FIRST);
  const down = await page.evaluate(namesBelow);
  for (let i = 1; i <= SCROLL * FPS && down; i++) {
    const x = i / (SCROLL * FPS);
    await page.evaluate((y) => window.scrollTo(0, y), down * (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2));
    await roll();
  }
  // a date under gold foil: scratched as a guest would, or the film would never say when
  const foil = await page.evaluate(() => {
    const c = [...document.querySelectorAll("canvas[class*='scratchFoil']")].find((n) => {
      const r = n.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    });
    return c ? c.getBoundingClientRect().toJSON() : null;
  });
  if (foil) {
    await rollFor(0.4);
    const rows = Math.max(3, Math.ceil(foil.height / 24));
    const steps = Math.round(2.4 * FPS);
    for (let i = 0; i <= steps; i++) {
      const at = (i / steps) * rows;
      const row = Math.min(rows - 1, Math.floor(at));
      const x = foil.left + foil.width * (row % 2 ? 1 - (at - row) : at - row);
      const y = foil.top + (foil.height * (row + 0.5)) / rows;
      await page.evaluate(
        ([clientX, clientY]) =>
          document
            .querySelector("canvas[class*='scratchFoil']")
            ?.dispatchEvent(new PointerEvent("pointermove", { clientX, clientY, pointerType: "touch", bubbles: true })),
        [x, y],
      );
      await roll();
    }
  }
  await rollFor(Math.min(LAST, LONGEST - seconds()));

  if (encoder) {
    encoder.stdin.end();
    const code = await encoder.done;
    if (code) throw new Error(`ffmpeg stopped with ${code}`);
  }
  console.log(JSON.stringify({ seconds: +seconds().toFixed(1), tap: +tapAt.toFixed(1), opened: +openedAt.toFixed(1) }));
} finally {
  if (encoder?.exitCode === null) encoder.kill("SIGKILL"); // after an error it would wait for pictures, and the job with it
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}

/** Runs in the page: how far to scroll to centre the names, the date and the place; 0 when the first screen says it all. */
function namesBelow() {
  const title = document.querySelector("h1");
  if (!title) return 0;
  const box = (n) => n.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - innerHeight;
  const centre = (top, bottom) => Math.round(Math.min(max, Math.max(0, (top + bottom) / 2 + scrollY - innerHeight / 2)));
  /** Elements whose own text matches, large enough to be read (not the texts for screen readers). */
  const texts = (match) => {
    const found = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      const r = box(el);
      if (match(walk.currentNode.data) && r.height > 8 && r.width > 8 && !el.closest("script,style")) found.push(el);
    }
    return found;
  };
  const onScreen = (el) => box(el).top >= 0 && box(el).bottom <= innerHeight * 0.96;

  // names printed on the opening's own object (card, frame, painted page), above the title of the page
  const name = title.textContent.trim().split(/[\s&]+/)[0];
  if (texts((t) => t.includes(name)).some((el) => onScreen(el) && !title.contains(el))) {
    const years = texts((t) => /(^|\D)20\d\d(\D|$)/.test(t));
    const foil = document.querySelector("canvas[class*='scratchFoil']");
    if (years.some((el) => onScreen(el) && !foil?.parentElement.contains(el))) return 0;
    const date = foil ?? years[0];
    return date ? centre(box(date).top, box(date).bottom) : 0;
  }

  const { top } = box(title);
  let { bottom } = box(title);
  // the date and the place follow the names; what comes next (countdown, buttons) stays out
  for (let n = title.nextElementSibling; n; n = n.nextElementSibling) {
    if (!n.textContent.trim() || box(n).bottom - top > innerHeight * 0.8) break;
    bottom = box(n).bottom;
  }
  return top >= 0 && bottom <= innerHeight * 0.96 ? 0 : centre(top, bottom);
}

function encode(file) {
  const ff = spawn(
    "ffmpeg",
    [
      ...["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-"],
      // some phones treat a film without a sound track as a GIF: give it a silent one
      ...["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-shortest"],
      ...["-vf", "scale=1080:1920:out_color_matrix=bt709:out_range=tv,format=yuv420p"],
      ...["-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "21", "-maxrate", "6M", "-bufsize", "12M"],
      ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"],
      ...["-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", file],
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  ff.done = new Promise((r) => ff.on("close", r));
  return ff;
}

/**
 * The site sends its films whole, without byte ranges, and a browser cannot move inside such a film (every seek goes back
 * to 0, so the opening never advances): the recorder answers for it, with ranges. Without H.264 the film is converted too.
 */
async function openFilms(page) {
  const h264 = await page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.42E01E"'));
  const kept = new Map();
  await page.route(/\.mp4(\?|$)/, async (route) => {
    const url = route.request().url();
    if (!kept.has(url)) {
      let body = await (await route.fetch({ headers: {} })).body();
      if (!h264) {
        const src = join(work, "in.mp4");
        const dst = join(work, "out.webm");
        writeFileSync(src, body);
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-an", "-c:v", "libvpx", "-b:v", "6M", "-g", "8", "-deadline", "realtime", "-cpu-used", "8", dst]);
        body = readFileSync(dst);
      }
      kept.set(url, body);
    }
    const body = kept.get(url);
    const contentType = h264 ? "video/mp4" : "video/webm";
    const m = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? "");
    if (!m) return route.fulfill({ body, contentType, headers: { "accept-ranges": "bytes" } });
    const from = Number(m[1]);
    const to = Math.min(body.length - 1, m[2] ? Number(m[2]) : body.length - 1);
    await route.fulfill({
      status: 206,
      body: body.subarray(from, to + 1),
      contentType,
      headers: { "accept-ranges": "bytes", "content-range": `bytes ${from}-${to}/${body.length}` },
    });
  });
}
