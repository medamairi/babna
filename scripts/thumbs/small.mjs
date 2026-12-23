/**
 * Small pictures for the home page (step cards): 264x352 copies of the gallery thumbnails, about 10 KB
 * each instead of 50. Run after scripts/thumbs/gallery.mjs when one of these templates changes:
 *   node scripts/thumbs/small.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const CODES = ["SG14", "SG36", "SG38"];
mkdirSync("public/thumbs/small", { recursive: true });
for (const code of CODES) {
  const { size } = await sharp(`public/thumbs/${code}/cover-1.webp`)
    .resize(264, 352)
    .webp({ quality: 72 })
    .toFile(`public/thumbs/small/${code}.webp`);
  console.log(code, `${Math.round(size / 1024)} KB`);
}
