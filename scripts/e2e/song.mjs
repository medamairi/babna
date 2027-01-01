/**
 * The music of the invitation on a phone: a suggested song is heard and chosen in the editor, or the host's own file is
 * picked and cut; either must play from the tap that opens the invitation, in the full-screen preview.
 * ONLY=list or ONLY=file plays one of the two; SONG=/path/to/file tries another file, 110 s or longer.
 *
 *   node scripts/e2e/song.mjs [http://localhost:3000] [SG43,SG1] [folder for pictures]
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const CODES = (process.argv[3] ?? "SG43,SG1,SG38").split(",");
const shots = process.argv[4];
const browser = await chromium.launch();
let bad = 0;
/** The preview, its opening and the song: silent, playing from the tap, off and on with the button. */
async function plays(page, ok, long, shot) {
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
  ok(`length (${now.long})`, now.long > long - 1 && now.long < 90.5);
  const button = dialog.locator("[data-song=file] button");
  await button.waitFor({ timeout: 1000 }); // over the opening already
  const top = () =>
    button.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
  ok("speaker over the opening", await top());
  if (shot) await page.screenshot({ path: shot.replace(".png", "-opening.png") });
  ok("no player window", (await dialog.locator("iframe[src*=youtube]").count()) === 0);
  if (shot) await page.screenshot({ path: shot });
  await button.tap();
  ok("silenced", (await read()).paused);
  if (shot) await page.screenshot({ path: shot.replace(".png", "-muted.png") });
  await button.tap();
  ok("starts again", !(await read()).paused);
  await dialog.locator("[class*=gateInner]").waitFor({ state: "detached" });
  await dialog.evaluate((el) => el.scrollTo(0, 1800));
  await page.waitForTimeout(300);
  ok("speaker while scrolling", await top());
}
/** A suggested song: heard in the editor, chosen, playing from the opening, its author named at the end. */
async function list(code, locale, track) {
  const t = JSON.parse(readFileSync(`src/messages/${locale}.json`, "utf8")).editor;
  const ctx = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined });
  const page = await ctx.newPage();
  const fails = [];
  const ok = (name, pass) => pass || fails.push(name);
  page.on("pageerror", (e) => fails.push(e.message));
  page.setDefaultTimeout(25000);
  try {
    await page.goto(`${BASE}/${locale}/creer?modele=${code}`);
    await page.getByRole("button", { name: t.steps.options }).click();
    const field = page.locator("[data-song-field]");
    ok("no link to paste", (await field.locator("input[type=url], input[type=text]").count()) === 0);
    const row = (id) => field.locator(`[data-track=${id}]`);
    const heard = () =>
      field
        .locator("audio")
        .first()
        .evaluate((a) => [!a.paused, a.src.split("/").pop()].join());
    ok("list closed", !(await row("carefree").isVisible()));
    await field.getByRole("button", { name: t.songList.open }).tap();
    await row("carefree").getByRole("button", { name: t.songList.listen }).tap();
    await page.waitForTimeout(600);
    ok("heard", (await heard()) === "true,carefree");
    await row(track).getByRole("button", { name: t.songList.listen }).tap();
    await page.waitForTimeout(600);
    ok("only the last one is heard", (await heard()) === `true,${track}`);
    ok("one pause button", (await field.locator("li").getByRole("button", { name: t.songList.pause }).count()) === 1);
    await row(track).getByRole("button", { name: t.songList.pause }).tap();
    ok("paused", (await heard()).startsWith("false"));
    await row(track).getByRole("button", { name: t.songList.choose }).tap();
    ok("chosen", (await field.locator("[aria-pressed=true]").count()) === 1);
    if (shots) await field.screenshot({ path: `${shots}/${code}-${locale}-list.png` });
    await page.getByRole("button", { name: t.showPreview, exact: true }).click();
    await plays(page, ok, 60, shots && `${shots}/${code}-${locale}-list-open.png`);
    const credit = page.getByRole("dialog").getByText("Kevin MacLeod");
    await credit.scrollIntoViewIfNeeded();
    ok("author named", await credit.isVisible());
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-credit.png` });
  } catch (e) {
    fails.push(e.message.split("\n").slice(0, 3).join(" "));
    if (shots) await page.screenshot({ path: `${shots}/${code}-${locale}-failed.png` });
  }
  bad += fails.length;
  console.log(code, locale, "list", fails.length ? `FAIL ${fails.join(" | ")}` : "ok");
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
    await plays(page, ok, 90, shots && `${shots}/${code}-${locale}-file.png`);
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
const songs = ["canon-in-d", "reunited", "life-of-riley", "canon-harps"];
const queue = CODES.map((c, i) => [c, i % 2 ? "ar" : "fr", songs[i % songs.length]]);
await Promise.all(
  [1, 2, 3, 4].map(async () => {
    for (let j; (j = queue.shift());) {
      if (process.env.ONLY !== "file") await list(...j);
      if (process.env.ONLY !== "list") await file(...j);
    }
  }),
);
await browser.close();
process.exit(bad ? 1 : 0);
