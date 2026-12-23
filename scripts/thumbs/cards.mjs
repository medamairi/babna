/**
 * Pictures of the gift card of every template in every palette, with sample names (home page, template preview, catalogue). The words are drawn
 * by the site's own CardStudio, so the pictures are what the customer downloads. Run when a card changes:
 *   npm run dev, then: node scripts/thumbs/cards.mjs [codes]
 * It adds a temporary page to the dev site and removes it at the end.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = "public/thumbs/cards";
const DIR = "src/app/[locale]/cartes-thumbs";
mkdirSync(OUT, { recursive: true });
mkdirSync(DIR, { recursive: true });
writeFileSync(
  `${DIR}/page.tsx`,
  `import { templateFontVars } from "@/app/i/fonts";
import { CardStudio } from "@/components/card/CardStudio";
import { cardArt } from "@/lib/cards/art";
import { cardFontVars } from "@/lib/cards/fonts";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getDemoInvitation } from "@/lib/invitations/demo";
import { isAvailable, TEMPLATES } from "@/lib/templates";

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string; p?: string }> }) {
  const { code, p } = await searchParams;
  const t = await getDictionary("fr");
  const all = TEMPLATES.filter(isAvailable);
  const tpl = all.find((x) => x.code === code);
  if (!tpl) return <pre id="codes">{all.map((x) => x.code + ":" + x.palettes.length).join(" ")}</pre>;
  const i = Number(p ?? 0);
  return (
    <div className={templateFontVars}>
      <CardStudio content={getDemoInvitation("demo-" + tpl.slug)!.content} palette={tpl.palettes[i]} art={cardArt(tpl, i)}
        fontVars={cardFontVars(tpl)} url="https://babna.tn" fileName="x" t={t.card} compact />
    </div>
  );
}
`,
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${BASE}/fr/cartes-thumbs`, { timeout: 90000 });
  const all = (await page.textContent("#codes")).split(" ").map((x) => x.split(":"));
  const wanted = process.argv.slice(2);
  const cards = all
    .filter(([code]) => !wanted.length || wanted.includes(code))
    .flatMap(([code, n]) => Array.from({ length: Number(n) }, (_, i) => ({ code, i })));
  for (const { code, i } of cards) {
    const file = `${code}${i ? `-${i + 1}` : ""}.webp`; // same names as paperCardUrl()
    await page.goto(`${BASE}/fr/cartes-thumbs?code=${code}&p=${i}`);
    await page.waitForSelector("canvas.opacity-100", { timeout: 60000 });
    const url = await page.evaluate(() => document.querySelector("canvas").toDataURL("image/jpeg", 0.95));
    const { size } = await sharp(Buffer.from(url.split(",")[1], "base64"))
      .resize(480)
      .webp({ quality: 74 })
      .toFile(`${OUT}/${file}`);
    console.log(file, `${Math.round(size / 1024)} KB`);
  }
} finally {
  await browser.close();
  rmSync(DIR, { recursive: true });
}
