// node render.js out_dir [scale: 3 = full 1170x2532, 1 = preview] [CODE,CODE] [palettes e.g. 1,2,3]
// Writes <CODE>_<n>.svg and <CODE>_<n>.png, named for scripts/import-hq.mjs.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// Palettes come straight from the template library data.
const PAL = Object.fromEntries(require('../../template-library-v4/_generator/data4.js').map((t) => [t.code, t]));
const S = Object.assign({}, ...['./scenes-w', './scenes-j', './scenes-p', './scenes-c'].filter((m) => fs.existsSync(m + '.js')).map(require));
(async () => {
  const [,, out, scale = '3', codes = Object.keys(S).join(','), pals = '1,2,3'] = process.argv;
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +scale / 3 });
  for (const code of codes.split(',')) for (const n of pals.split(',').map(Number)) {
    const t0 = Date.now();
    const svg = S[code](PAL[code].pal[n - 1], n);
    const sp = path.join(out, `${code}_${n}.svg`); fs.writeFileSync(sp, svg);
    await pg.goto('file://' + path.resolve(sp));
    await pg.setViewportSize({ width: 1170, height: 2532 });
    await pg.screenshot({ path: path.join(out, `${code}_${n}.png`), clip: { x: 0, y: 0, width: 1170, height: 2532 } });
    console.log(code, n, Date.now() - t0, 'ms', Math.round(svg.length / 1024) + 'KiB svg');
  }
  await b.close();
})();
