// Imports HQ illustrations (Gemini / Nano Banana renders) into the app.
// Run: node scripts/import-hq.mjs <folder>   then: node scripts/gen-templates.mjs
//
// Files are named <CODE>_<palette>.<png|jpg|jpeg|webp>, for example W1_1.png, J1_2.jpg (palette 1 to 3).
// Each is cropped to the invitation's portrait frame (390:844), resized to 1170 x 2532 and saved as
// WebP in public/templates-hq/<CODE>/palette-<n>.webp. Files that do not match are listed and skipped.
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

export const HQ_WIDTH = 1170;
export const HQ_HEIGHT = 2532;
const NAME = /^([A-Z]\d{1,2})[_-](?:p(?:alette)?[_-]?)?([1-3])\.(png|jpe?g|webp)$/i;

/** Parses a file name into a template code and a palette number, or undefined. */
export function parseHqName(file) {
  const m = NAME.exec(file);
  return m ? { code: m[1].toUpperCase(), palette: Number(m[2]) } : undefined;
}

/** Converts one image; returns the output path and its size in bytes. */
export async function importHq(input, outRoot, code, palette) {
  const dir = join(outRoot, code);
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `palette-${palette}.webp`);
  const info = await sharp(input)
    .rotate()
    .resize(HQ_WIDTH, HQ_HEIGHT, { fit: "cover", position: "attention" })
    .webp({ quality: 78, effort: 5 })
    .toFile(out);
  return { out, bytes: info.size };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const src = process.argv[2];
  if (!src) {
    console.error("Usage: node scripts/import-hq.mjs <folder>");
    process.exit(1);
  }
  const { TEMPLATES } = await import("../src/lib/templates/catalogue.ts");
  const codes = new Set(TEMPLATES.map((t) => t.code));
  const outRoot = new URL("../public/templates-hq/", import.meta.url).pathname;
  for (const file of readdirSync(src).sort()) {
    const parsed = parseHqName(file);
    if (!parsed || !codes.has(parsed.code)) {
      console.log(`skip  ${file} (expected CODE_palette.png, e.g. W1_1.png)`);
      continue;
    }
    const { out, bytes } = await importHq(join(src, file), outRoot, parsed.code, parsed.palette);
    console.log(`ok    ${file} -> ${out.replace(/.*public\//, "public/")} (${Math.round(bytes / 1024)} KiB)`);
  }
  console.log("Now run: node scripts/gen-templates.mjs");
}
