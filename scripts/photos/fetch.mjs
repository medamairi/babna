// Finds and imports free-licence photos for the template backgrounds. Runs on GitHub Actions
// Run: node scripts/photos/fetch.mjs (reads scripts/photos/request.json).
//
//   mode "candidates": searches Wikimedia Commons quality images and Openverse (photographs under CC0, public domain, CC BY or CC BY-SA, commercial use
//   allowed) for each query and writes small previews plus metadata to
//   design/photo-candidates/<CODE>/ so a person can choose.
//   mode "final": downloads each pick at full size, grades it light for its palette and writes
//   public/templates-hq/<CODE>/palette-<n>.webp and the credits file public/templates-hq/credits.json.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = new URL("../../", import.meta.url).pathname;
const req = JSON.parse(readFileSync(join(ROOT, "scripts/photos/request.json"), "utf8"));
// Wikimedia asks for a descriptive User-Agent (generic ones are throttled).
const UA = { "User-Agent": "TemplatePhotoFetcher/1.0 (low-volume script; contact via commons talk)", "Accept": "application/json" };

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// Openverse limits anonymous use: back off and retry on 429.
async function get(url, headers) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers });
    if (r.status !== 429 || i >= 8) return r;
    await wait(15000 * (i + 1));
  }
}
async function json(url) {
  const r = await get(url, UA);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
async function bytes(url) {
  const r = await get(url, { "User-Agent": UA["User-Agent"] });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

// Wikimedia Commons, limited to its curated "Quality images" (free licences only, see FREE below).
const FREE = /^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)/i;
async function commons(q) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  for (const [k, v] of Object.entries({
    action: "query", format: "json", generator: "search", gsrnamespace: "6", gsrlimit: "40",
    gsrsearch: `${q} incategory:Quality_images filetype:bitmap`, prop: "imageinfo",
    iiprop: "url|size|extmetadata", iiurlwidth: "1280",
  })) u.searchParams.set(k, v);
  const d = await json(u.href);
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, "").trim();
  return Object.values(d.query?.pages || {})
    .map((p) => ({ p, i: p.imageinfo?.[0], m: p.imageinfo?.[0]?.extmetadata || {} }))
    .filter(({ i, m }) => i && i.height >= i.width * 0.6 && FREE.test(strip(m.LicenseShortName?.value)))
    .map(({ p, i, m }) => ({ p, i: { ...i, thumburl: i.thumburl.split("?")[0].replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/") }, m }))
    .map(({ p, i, m }) => ({
      id: `w-${p.pageid}`, source: "Wikimedia Commons", licence: strip(m.LicenseShortName?.value),
      thumb: i.thumburl.replace(/\/1280px-/, "/330px-"), full: i.thumburl, page: i.descriptionurl,
      author: strip(m.Artist?.value).slice(0, 120), alt: p.title.replace(/^File:/, ""),
    }));
}

async function openverse(q) {
  const d = await json(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,by,by-sa,pdm&license_type=commercial&category=photograph&size=large&page_size=20`);
  return d.results.filter((p) => !p.mature).map((p) => ({
    id: `o-${p.id.slice(0, 8)}`, source: p.source, licence: `${p.license.toUpperCase()} ${p.license_version || ""}`.trim(),
    thumb: p.thumbnail, full: p.url, page: p.foreign_landing_url, author: p.creator, alt: p.title || "",
  }));
}

async function candidates() {
  const base = join(ROOT, "design/photo-candidates");
  for (const [code, queries] of Object.entries(req.queries)) {
    const dir = join(base, code);
    if (existsSync(join(dir, "candidates.json")) && JSON.parse(readFileSync(join(dir, "candidates.json"), "utf8")).length >= 24) continue;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const seen = new Set();
    const list = [];
    for (const q of queries) {
      const SOURCES = { commons, openverse };
      for (const [name, fn] of Object.entries(SOURCES).filter(([n]) => (req.sources || Object.keys(SOURCES)).includes(n))) {
        try {
          await wait(3000); // stay well under the APIs' rate limits
          for (const p of await fn(q)) if (!seen.has(p.id)) { seen.add(p.id); list.push({ ...p, query: q }); }
        } catch (e) { console.log(`warn ${code} ${name} "${q}": ${e.message}`); }
      }
    }
    const kept = [];
    for (const p of list.slice(0, 48)) {
      try {
        await wait(400);
        await sharp(await bytes(p.thumb)).resize(240, 520, { fit: "cover" }).jpeg({ quality: 70 }).toFile(join(dir, `${p.id}.jpg`));
        kept.push(p);
      } catch (e) { console.log(`warn ${code} ${p.id}: ${e.message}`); }
    }
    writeFileSync(join(dir, "candidates.json"), JSON.stringify(kept, null, 1));
    console.log(`${code}: ${kept.length} candidates`);
  }
}

// Commons serves fixed thumbnail steps: ask for the largest that exists, so a 1170x2532 crop is not upscaled.
async function large(url) {
  if (!url.includes("/1280px-")) return bytes(url);
  for (const w of [2560, 1920]) {
    try { return await bytes(url.replace("/1280px-", `/${w}px-`)); } catch { /* try the next step */ }
  }
  return bytes(url);
}

// Light grading per palette: a soft wash of the palette's light colour keeps the photo bright and on-palette.
async function final() {
  const credits = [];
  for (const [code, picks] of Object.entries(req.picks)) {
    const meta = JSON.parse(readFileSync(join(ROOT, "design/photo-candidates", code, "candidates.json"), "utf8"));
    for (const [palette, pick] of Object.entries(picks)) {
      const p = meta.find((m) => m.id === pick.id);
      if (!p) throw new Error(`${code} ${pick.id} not in candidates`);
      const out = join(ROOT, "public/templates-hq", code, `palette-${palette}.webp`);
      mkdirSync(join(ROOT, "public/templates-hq", code), { recursive: true });
      const { width, height } = { width: 1170, height: 2532 };
      const cached = join(ROOT, "design/photo-candidates", code, `full-${p.id}.jpg`);
      if (!existsSync(cached)) writeFileSync(cached, await large(p.full));
      const img = sharp(readFileSync(cached)).rotate().resize(width, height, { fit: "cover", position: pick.position || "attention" });
      const tint = pick.tint || "#FFFFFF";
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16));
      // The names and date sit in the upper middle: wash that band more so the text reads on any photo.
      const a = pick.wash ?? 0.18, band = pick.band ?? 0.42, fill = `rgb(${r},${g},${b})`;
      const wash = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${fill}" stop-opacity="${a}"/>
          <stop offset="0.22" stop-color="${fill}" stop-opacity="${band}"/>
          <stop offset="0.62" stop-color="${fill}" stop-opacity="${band}"/>
          <stop offset="0.85" stop-color="${fill}" stop-opacity="${a}"/>
          <stop offset="1" stop-color="${fill}" stop-opacity="${a}"/>
        </linearGradient></defs><rect width="100%" height="100%" fill="url(#w)"/></svg>`);
      await img.modulate({ brightness: pick.brightness ?? 1.04, saturation: pick.saturation ?? 0.92 })
        .composite([{ input: wash, blend: "over" }]).webp({ quality: 78, effort: 5 }).toFile(out);
      credits.push({ code, palette: Number(palette), author: p.author, source: p.source, licence: p.licence, page: p.page });
      console.log(`ok ${code} palette ${palette} <- ${p.id}`);
    }
  }
  writeFileSync(join(ROOT, "public/templates-hq/credits.json"), JSON.stringify(credits, null, 1) + "\n");
}

if (req.mode === "final") await final(); else await candidates();
