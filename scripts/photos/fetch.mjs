// Finds and imports free-licence photos for the template backgrounds. Runs on GitHub Actions
// Run: node scripts/photos/fetch.mjs (reads scripts/photos/request.json).
//
//   mode "candidates": searches Openverse (photographs under CC0, public domain or CC BY, commercial use
//   allowed) for each query and writes small previews plus metadata to
//   design/photo-candidates/<CODE>/ so a person can choose.
//   mode "final": downloads each pick at full size, grades it light for its palette and writes
//   public/templates-hq/<CODE>/palette-<n>.webp and the credits file public/templates-hq/credits.json.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = new URL("../../", import.meta.url).pathname;
const req = JSON.parse(readFileSync(join(ROOT, "scripts/photos/request.json"), "utf8"));
const UA = { "User-Agent": "babna-template-photos/1.0", "Accept": "application/json" };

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

async function openverse(q) {
  const d = await json(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,by,pdm&license_type=commercial&category=photograph&size=large&page_size=20`);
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
      for (const [name, fn] of [["openverse", openverse]]) {
        try {
          for (const p of await fn(q)) if (!seen.has(p.id)) { seen.add(p.id); list.push({ ...p, query: q }); }
        } catch (e) { console.log(`warn ${code} ${name} "${q}": ${e.message}`); }
      }
    }
    const kept = [];
    for (const p of list.slice(0, 48)) {
      try {
        await sharp(await bytes(p.thumb)).resize(240, 520, { fit: "cover" }).jpeg({ quality: 70 }).toFile(join(dir, `${p.id}.jpg`));
        kept.push(p);
      } catch (e) { console.log(`warn ${code} ${p.id}: ${e.message}`); }
    }
    writeFileSync(join(dir, "candidates.json"), JSON.stringify(kept, null, 1));
    console.log(`${code}: ${kept.length} candidates`);
  }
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
      const img = sharp(await bytes(p.full)).rotate().resize(width, height, { fit: "cover", position: pick.position || "attention" });
      const tint = pick.tint || "#FFFFFF";
      const wash = await sharp({ create: { width, height, channels: 4, background: tint } })
        .ensureAlpha(pick.wash ?? 0.18).png().toBuffer();
      await img.modulate({ brightness: pick.brightness ?? 1.04, saturation: pick.saturation ?? 0.92 })
        .composite([{ input: wash, blend: "over" }]).webp({ quality: 78, effort: 5 }).toFile(out);
      credits.push({ code, palette: Number(palette), author: p.author, source: p.source, licence: p.licence, page: p.page });
      console.log(`ok ${code} palette ${palette} <- ${p.id}`);
    }
  }
  writeFileSync(join(ROOT, "public/templates-hq/credits.json"), JSON.stringify(credits, null, 1) + "\n");
}

if (req.mode === "final") await final(); else await candidates();
