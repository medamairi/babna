// Link preview of the site (WhatsApp, Facebook): public/brand/partage-<fr|ar>.jpg, 1200x630.
// Run it against a running site, whose fonts and pictures it uses: node scripts/seo/share-image.mjs http://localhost:3000
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] ?? "http://localhost:3000";

const TEXT = {
  fr: { logo: "babna-logo-horizontal-light", title: "Invitation digitale", sub: "Mariage, fiançailles, fête", lang: "Français et arabe" },
  ar: { logo: "babna-logo-horizontal-arabe-dabord-light", title: "دعوة رقمية", sub: "زفاف، خطوبة، حفلات", lang: "بالعربية والفرنسية" },
};
const phone = (code, locale, style) =>
  `<img src="/thumbs/${code}/inside-${locale}-1.webp" style="position:absolute;object-fit:cover;border:9px solid #fff;border-radius:38px;box-shadow:0 24px 60px rgb(58 22 32/.25);${style}">`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light", javaScriptEnabled: false });
for (const [locale, t] of Object.entries(TEXT)) {
  await page.goto(`${BASE}/${locale}`);
  const side = locale === "ar" ? "left" : "right";
  await page.evaluate((html) => (document.body.innerHTML = html), `
    <div style="position:fixed;inset:0;z-index:99;overflow:hidden;background:linear-gradient(120deg,#fbf8f3 35%,#f8ecd3 70%,#f3d9d2)">
      <div style="position:absolute;inset-inline-start:72px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;color:#2b141a">
        <img src="/brand/${t.logo}.svg" style="height:76px;width:auto;align-self:flex-start">
        <div class="font-display" style="font-size:66px;line-height:1.15;font-weight:600;margin-top:44px;color:#7d1f36">${t.title}</div>
        <div style="font-size:34px;margin-top:20px">${t.sub}</div>
        <div style="font-size:28px;margin-top:10px;color:#86621f">${t.lang}</div>
        <div style="font-size:28px;font-weight:600;margin-top:36px"><bdi dir="ltr">babna.tn</bdi></div>
      </div>
      ${phone("SG25", locale, `${side}:360px;top:150px;width:205px;height:400px;transform:rotate(-7deg)`)}
      ${phone("SG42", locale, `${side}:36px;top:150px;width:205px;height:400px;transform:rotate(7deg)`)}
      ${phone("SG38", locale, `${side}:172px;top:60px;width:255px;height:510px`)}
    </div>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/brand/partage-${locale}.jpg`, type: "jpeg", quality: 84 });
}
await browser.close();
