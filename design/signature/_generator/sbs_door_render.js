// Renders the Sidi Bou door layers (sbs_door_svg.py) to transparent PNGs at 780x1688.
// NODE_PATH=/opt/node22/lib/node_modules node sbs_door_render.js /tmp/sbs2
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const dir = process.argv[2] || "/tmp/sbs2";
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const svg = fs.readFileSync(`${dir}/${f}`, "utf8");
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: `${dir}/${f.replace(".svg", ".png")}`, omitBackground: true, clip: { x: 0, y: 0, width: 390, height: 844 } });
  }
  await b.close();
})();
