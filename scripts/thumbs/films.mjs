/**
 * Catalogue thumbnails of the film templates (Dec 12 2026): SG22 L'écrin, SG23 Hammam de la mariée, SG24 Chebbek.
 * The thumbnail is the first frame of the Blender film (public/signature/<folder>/cover.webp), the closed box, the
 * hammam's entrance or the closed window, at 780 x 1688 like the others; the catalogue crops it to 3:4.
 * The film is the same in every palette, so each palette gets the same picture. Run: node scripts/thumbs/films.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const FILMS = [
  { code: "SG22", folder: "ecrin", palettes: 3 },
  { code: "SG23", folder: "hammam", palettes: 3 },
  { code: "SG24", folder: "chebbek", palettes: 3 },
];

for (const f of FILMS) {
  mkdirSync(`public/templates-hq/${f.code}`, { recursive: true });
  const img = await sharp(`public/signature/${f.folder}/cover.webp`).resize(780, 1688, { fit: "cover" }).webp({ quality: 86 }).toBuffer();
  for (let i = 1; i <= f.palettes; i++) await sharp(img).toFile(`public/templates-hq/${f.code}/palette-${i}.webp`);
  console.log(f.code, "ok");
}
