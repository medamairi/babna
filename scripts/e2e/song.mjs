/**
 * The host's YouTube link, from the editor to the sound: on a phone, adds the link, opens the full-screen preview, plays
 * the opening, taps the song button of the first screen, scrolls, stops. YouTube itself is replaced by a stand-in that
 * writes down what it is asked (so this proves the button and the order of things, not YouTube's own playback).
 *
 * Then the same with a song file, which must play from the tap that opens the invitation (FILE_ONLY=1: only this part).
 * SONG=/path/to/file tries another file, 110 s or longer.
 *
 *   node scripts/e2e/song.mjs [http://localhost:3000] [SG43,SG1] [folder for pictures]
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const CODES = (process.argv[3] ?? "SG43,SG1,SG38").split(",");
const shots = process.argv[4];
const PLAYER = `<body style="margin:0;background:#111;color:#fff;font:14px sans-serif"><p>YouTube (stand-in)</p><script>
addEventListener("message",e=>{let m=JSON.parse(e.data);if(m.event==="listening")setTimeout(()=>parent.postMessage('{"event":"onReady"}',"*"),300);
if(m.func)document.body.dataset.asked=m.func})</script>`;

const browser = await chromium.launch();
let bad = 0;
async function run(code, locale, iphone) {
  const t = JSON.parse(readFileSync(`src/messages/${locale}.json`, "utf8"));
  const ctx = await browser.newContext({ ...devices[iphone ? "iPhone 13" : "Pixel 7"], defaultBrowserType: undefined });
  await ctx.route(/youtube-nocookie\.com/, (r) => r.fulfill({ contentType: "text/html", body: PLAYER }));
  await ctx.route(/youtube\.com\/oembed/, (r) =>
    /PRIVATE/.test(r.request().url())
      ? r.fulfill({ status: 401, body: "Unauthorized" })
      : r.fulfill({ json: { title: "Une chanson" } }),
  );
  const page = await ctx.newPage();
  const fails = [];
  const ok = (name, pass) => pass || fails.push(name);
  page.on("pageerror", (e) => fails.push(e.message));
  page.setDefaultTimeout(20000);
  try {
    await page.goto(`${BASE}/${locale}/creer?modele=${code}`);
    await page.getByRole("button", { name: t.editor.steps.options }).click();
    // a wrong link, a video YouTube keeps to itself, then what a phone really shares
    const field = page.locator("[data-song-field]");
    const link = page.getByLabel(t.editor.songLink);
    const says = (words) =>
      field
        .getByText(words)
        .waitFor({ timeout: 5000 })
        .then(
          () => true,
          () => false,
        );
    await link.fill("https://www.youtube.com/@artist");
    ok("a wrong link is refused", await says(t.editor.songInvalid));
    await link.fill("https://youtu.be/PRIVATEvide");
    ok("a private video is refused", await says(t.editor.songBlocked));
    await field.getByRole("button", { name: t.editor.songRemove }).click();
    ok("link removed", (await link.inputValue()) === "");
    await link.fill("Notre chanson https://youtu.be/dQw4w9WgXcQ?si=abc&t=1m5s");
    ok("link cleaned", (await link.inputValue()) === "https://youtu.be/dQw4w9WgXcQ");
    ok("title shown", await says("Une chanson"));
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-0.png` });
    await page.getByRole("button", { name: t.editor.showPreview, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("[data-kind][data-state=closed]").waitFor();
    const dock = dialog.locator("[data-song]");
    const frame = dialog.locator("iframe");
    ok("nothing before the opening", (await dock.count()) === 0 && (await frame.count()) === 0);
    await page.waitForTimeout(1500);
    const { width, height } = page.viewportSize();
    await page.touchscreen.tap(width / 2, height / 2);
    await dock.locator("> button").waitFor();
    await page.waitForTimeout(1500);
    const pill = dock.locator("> button");
    const box = await pill.boundingBox();
    const high = page.viewportSize().height;
    ok("button on the first screen", box && box.y > 0 && box.y + box.height <= high);
    ok(iphone ? "player ready before the tap" : "no player before the tap", (await frame.count()) === (iphone ? 1 : 0));
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-1.png` });
    await pill.tap();
    await page.waitForTimeout(900);
    const src = new URL(await frame.getAttribute("src"));
    ok(
      "the song of the link",
      src.pathname === "/embed/dQw4w9WgXcQ" &&
        src.searchParams.get("start") === "65" &&
        src.searchParams.get("autoplay") === (iphone ? "0" : "1"),
    );
    ok("told to play", (await frame.contentFrame().locator("body").getAttribute("data-asked")) === "playVideo");
    await dialog.evaluate((el) => el.scrollTo(0, 1500));
    await page.waitForTimeout(300);
    const f = await frame.boundingBox();
    ok("player in sight while reading", f.width >= 200 && f.height >= 200 && f.y >= 0 && f.y + f.height <= high);
    const on = await frame.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [
        [2, 20],
        [r.width - 2, 20],
        [r.width - 2, r.height - 20],
        [20, r.height - 20],
      ].every(([x, y]) => document.elementFromPoint(r.x + x, r.y + y) === el);
    });
    ok("nothing over the player", on);
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-2.png` });
    await dock.getByRole("button").tap();
    ok("stopped", (await pill.count()) === 1 && !(await dock.getAttribute("data-on")));
  } catch (e) {
    fails.push(e.message.split("\n").slice(0, 3).join(" "));
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-failed.png` });
  }
  bad += fails.length;
  console.log(code, locale, iphone ? "iPhone" : "Android", fails.length ? `FAIL ${fails.join(" | ")}` : "ok");
  await ctx.close();
}
/** The song as a file: picked, cut, kept in the browser, playing from the tap that opens the invitation. */
async function file(code, locale) {
  const t = JSON.parse(readFileSync(`src/messages/${locale}.json`, "utf8"));
  const ctx = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined });
  const page = await ctx.newPage();
  const fails = [];
  const ok = (name, pass) => pass || fails.push(name);
  page.on("pageerror", (e) => fails.push(e.message));
  page.setDefaultTimeout(25000);
  try {
    await page.goto(`${BASE}/${locale}/creer?modele=${code}`);
    await page.getByRole("button", { name: t.editor.steps.options }).click();
    const field = page.locator("[data-song-file]");
    await field
      .locator("input[type=file]")
      .setInputFiles(process.env.SONG ?? { name: "chanson.wav", mimeType: "audio/wav", buffer: tone(120) });
    await field.locator("input[type=range]").fill("20");
    ok("rights come first", await field.getByRole("button", { name: t.editor.songFile.keep }).isDisabled());
    await field.getByRole("checkbox").check();
    if (shots) await field.screenshot({ path: `${shots}/${code}-${locale}-pick.png` });
    await field.getByRole("button", { name: t.editor.songFile.keep }).click();
    await field.getByText(t.editor.songFile.ready).waitFor();
    if (shots) await field.screenshot({ path: `${shots}/${code}-${locale}-kept.png` });
    await page.getByRole("button", { name: t.editor.showPreview, exact: true }).click();
    const dialog = page.getByRole("dialog");
    const audio = dialog.locator("audio");
    await audio.waitFor({ state: "attached" });
    const read = () => audio.evaluate((a) => ({ paused: a.paused, at: a.currentTime, long: a.duration }));
    await page.waitForTimeout(1500);
    ok("silent before the tap", (await read()).paused);
    const { width, height } = page.viewportSize();
    await page.touchscreen.tap(width / 2, height / 2);
    await page.waitForTimeout(700);
    const now = await read();
    ok(`plays with the opening ${JSON.stringify(now)}`, !now.paused && now.at > 0);
    ok(`about 90 s (${now.long})`, Math.abs(now.long - 90) < 0.5);
    const button = dialog.locator("[data-song=upload] button");
    await button.waitFor();
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-file.png` });
    await button.tap();
    ok("silenced", (await read()).paused);
    await button.tap();
    ok("starts again", !(await read()).paused);
  } catch (e) {
    fails.push(e.message.split("\n").slice(0, 3).join(" "));
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-failed.png` });
  }
  bad += fails.length;
  console.log(code, locale, "file", fails.length ? `FAIL ${fails.join(" | ")}` : "ok");
  await ctx.close();
}
/** A mono WAV that rises in pitch, so no song is needed in the repository. */
function tone(seconds, rate = 8000) {
  const wav = Buffer.alloc(44 + seconds * rate * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  [
    [16, 16, 4],
    [1, 20, 2],
    [1, 22, 2],
    [rate, 24, 4],
    [rate * 2, 28, 4],
    [2, 32, 2],
    [16, 34, 2],
  ].forEach(([v, at, n]) => wav.writeUIntLE(v, at, n));
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let i = 0; i < seconds * rate; i++)
    wav.writeInt16LE(Math.sin((i / rate) * 2 * Math.PI * 440) * 9000, 44 + i * 2);
  return wav;
}
if (!process.env.FILE_ONLY)
  await Promise.all(CODES.flatMap((c, i) => [run(c, i % 2 ? "ar" : "fr", true), ...(i ? [] : [run(c, "ar", false)])]));
const queue = CODES.map((c, i) => [c, i % 2 ? "ar" : "fr"]);
await Promise.all(
  [1, 2, 3, 4].map(async () => {
    for (let j; (j = queue.shift());) await file(...j);
  }),
);
await browser.close();
process.exit(bad ? 1 : 0);
