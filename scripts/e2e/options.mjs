/**
 * Every option of the editor against its preview: opens /creer for each template on sale (French and Arabic form),
 * fills in every field, ticks and unticks every section, and checks that the preview changes. No account needed.
 *
 *   node scripts/e2e/options.mjs [http://localhost:3000] [SG1,SG42]
 */
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const only = process.argv[3]?.split(",");
// the templates on sale are the ones with a printed card (tests/unit/card.test.ts keeps the two lists equal)
const CODES = only ?? [...new Set(readdirSync("public/signature/card").map((f) => f.split("-")[0].toUpperCase()))];
const messages = Object.fromEntries(["fr", "ar"].map((l) => [l, JSON.parse(readFileSync(`src/messages/${l}.json`, "utf8")).editor]));
messages.pricing = Object.fromEntries(["fr", "ar"].map((l) => [l, JSON.parse(readFileSync(`src/messages/${l}.json`, "utf8")).pricing]));
const SECTIONS = ["countdown", "programme", "map", "gallery", "dressCode", "gifts", "contact", "rsvp", "mabrouk", "scratchDate"];

const browser = await chromium.launch();
const results = [];

async function check(code, locale) {
  const t = messages[locale];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/\.(webp|png|jpg|woff2|mp4)/, (r) => r.abort());
  // YouTube stays out of the test: its player throws its own errors, and its answers change
  await ctx.route(/youtube-nocookie\.com/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await ctx.route(/youtube\.com\/oembed/, (r) => r.fulfill({ json: { title: "Une chanson" } }));
  const page = await ctx.newPage();
  const row = { code, locale, ok: [], bad: [] };
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const note = (name, pass) => (pass ? row.ok : row.bad).push(name);
  try {
    page.setDefaultTimeout(8000);
    await page.goto(`${BASE}/${locale}/creer?modele=${code}`);
    const frame = page.locator("aside .guest-tokens");
    await frame.locator("section, footer").first().waitFor();
    // digits tick (countdown): compare the page without them
    const snap = () => frame.evaluate((el) => el.innerHTML.replace(/[0-9]+/g, ""));
    const has = async (token) => {
      for (let i = 0; i < 15; i++) {
        if ((await frame.innerText()).toLowerCase().includes(token.toLowerCase())) return true;
        await page.waitForTimeout(40);
      }
      return false;
    };
    const step = (s) => page.getByRole("button", { name: t.steps[s] }).click();
    const lang = locale === "fr" ? t.inFrench : t.inArabic;
    const bi = async (name, label, token) => {
      const f = page.getByLabel(`${label} ${lang}`, { exact: true });
      if (!(await f.count())) return;
      // in Arabic an agenda item and a ceremony have the same label: the item comes last
      await (name === "agenda" ? f.last() : f.first()).fill(token);
      note(name, await has(token));
    };

    const type = await page.locator("select").first().inputValue();
    row.type = type;
    for (const [k, label] of [
      ["partnerA", type === "engagement" ? t.partnerAEngagement : t.partnerA],
      ["partnerB", type === "engagement" ? t.partnerBEngagement : t.partnerB],
      ["celebrant", t.celebrant],
      ["eventName", t.eventName],
      ["organizer", t.organizer],
      ["familyA", t.familyA],
      ["familyB", t.familyB],
      ["message", t.message],
      ["notice", t.notice],
    ])
      await bi(k, label, `Zz${k}`);
    if (type === "birthday") {
      await page.getByLabel(t.age).fill("37");
      note("age", await has("37"));
    }
    if (type === "conference") {
      const before = await snap();
      await page.getByLabel(t.registrationUrl).fill("https://example.org/form");
      await page.waitForTimeout(80);
      note("registration", (await snap()) !== before);
      await page.getByLabel(t.registrationUrl).fill("");
    }
    const verse = page.getByLabel(t.verse.title);
    if (await verse.count()) {
      const seen = new Set();
      for (const v of await verse.locator("option").evaluateAll((o) => o.map((x) => x.value))) {
        await verse.selectOption(v);
        await page.waitForTimeout(60);
        seen.add(await snap());
      }
      note("verse", seen.size === (await verse.locator("option").count()));
    }

    await step("ceremonies");
    await bi("ceremonyTitle", t.ceremonyTitle, "ZzTitle");
    await page.getByLabel(t.when).first().fill("2031-05-17T19:45");
    note("date", (await has("2031")) && (await has("19:45")));
    await page.getByLabel(t.venue).first().fill("ZzVenue");
    note("venue", await has("ZzVenue"));
    await page.getByLabel(t.address).first().fill("ZzAddress");
    note("address", await has("ZzAddress"));
    if (type === "conference") {
      await page.getByRole("button", { name: `+ ${t.addAgenda}` }).click();
      await bi("agenda", t.agendaTitle, "ZzAgenda");
      await page.getByRole("button", { name: `+ ${t.addSpeaker}` }).click();
      await page.getByLabel(t.speakerName).first().fill("ZzSpeaker");
      note("speaker", await has("ZzSpeaker"));
    }

    await step("design");
    const pals = page.locator("fieldset button[aria-pressed]");
    if ((await pals.count()) > 1) {
      const style = () => frame.evaluate((el) => el.querySelector("[style*='--sg-paper']")?.getAttribute("style"));
      const seen = new Set();
      for (let i = 0; i < (await pals.count()); i++) {
        await pals.nth(i).click();
        await page.waitForTimeout(60);
        seen.add(await style());
      }
      note("palettes", seen.size === (await pals.count()));
    }

    await step("options");
    await page.locator("input[type=tel]").fill("+216 20 000 000");
    const song = page.getByLabel(t.songLink);
    const before = await snap();
    await song.fill("https://youtu.be/dQw4w9WgXcQ");
    await page.waitForTimeout(80);
    note("song", (await snap()) !== before);
    await frame.locator("[data-song] > button").click();
    note("song player", /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(await frame.locator("iframe").getAttribute("src")));
    for (const key of SECTIONS) {
      const box = page.getByRole("checkbox", { name: t.sectionNames[key], exact: true });
      if (!(await box.count()) || (await box.isDisabled())) continue;
      if (key === "gallery") continue; // needs photos: below
      const a = await snap();
      await box.click();
      await page.waitForTimeout(80);
      note(`switch:${key}`, (await snap()) !== a);
      const words = page.getByLabel(`${t.sectionTexts[key]} ${lang}`, { exact: true });
      if (await words.count()) {
        await words.fill(`Zz${key}`);
        note(`${key} text`, await has(`Zz${key}`));
      }
      await box.click();
      await page.waitForTimeout(80);
    }

    // paid options: the address above the preview and the total follow the choice
    const paid = page.getByRole("checkbox", { name: new RegExp(messages.pricing[locale].addons.custom_link.name) });
    await paid.check();
    await page.getByLabel(t.paid.linkLabel, { exact: true }).fill("sarra-ali");
    note("paid link in the preview", (await page.locator("[data-address]").innerText()).endsWith("/sarra-ali"));
    note("paid total", /69/.test(await page.locator("[data-total]").innerText()));
    const film = page.getByRole("checkbox", { name: new RegExp(messages.pricing[locale].addons.opening_video.name) });
    await film.check();
    note("paid total with the film", /84/.test(await page.locator("[data-total]").innerText()));

    // the same tab on a phone: nothing wider than the screen
    await page.setViewportSize({ width: 360, height: 740 });
    await page.waitForTimeout(80);
    note("fits a phone", await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    await page.setViewportSize({ width: 1280, height: 900 });

    // photos need an account, so they are put in the saved draft
    await page.waitForFunction(() => localStorage.getItem("babna:draft")?.includes("+216"), null, { timeout: 4000 });
    await page.waitForTimeout(1300);
    await page.evaluate(() => {
      const draft = JSON.parse(localStorage.getItem("babna:draft"));
      const id = "00000000-0000-0000-0000-000000000000";
      const photo = (n) => `https://x.supabase.co/storage/v1/object/public/invitation-photos/${id}/${id}/${n}.webp`;
      draft.content.gallery = [photo("a"), photo("b"), photo("c")];
      localStorage.setItem("babna:draft", JSON.stringify(draft));
    });
    await page.reload();
    await step("options");
    const photos = () => frame.locator("img[src*='invitation-photos']").count();
    await frame.locator("section").first().waitFor();
    const off = await photos();
    await page.getByRole("checkbox", { name: t.sectionNames.gallery, exact: true }).check();
    await page.waitForTimeout(80);
    note("switch:gallery", (await photos()) > off && (await photos()) >= 3);
    note("paid link kept", (await page.locator("[data-address]").innerText()).endsWith("/sarra-ali"));
    // the other language of the invitation
    const shown = await snap();
    await page.getByRole("group", { name: t.previewLanguage }).locator("button[aria-pressed=false]").click();
    await page.waitForTimeout(80);
    note("preview language", (await snap()) !== shown);
  } catch (e) {
    row.bad.push(`script: ${String(e.message).split("\n")[0]}`);
  }
  if (errors.length) row.bad.push(`page error: ${errors[0]}`);
  results.push(row);
  await ctx.close();
}

const queue = CODES.flatMap((c) => ["fr", "ar"].map((l) => [c, l]));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await check(...job);
  }),
);
await browser.close();

const failures = {};
for (const r of results) for (const b of r.bad) (failures[b] ??= []).push(`${r.code}/${r.locale}`);
console.log(`${results.length} forms, ${results.reduce((n, r) => n + r.ok.length, 0)} checks passed`);
for (const [k, v] of Object.entries(failures)) console.log(`✗ ${k} (${v.length}): ${v.join(" ")}`);
process.exitCode = Object.keys(failures).length ? 1 : 0;
