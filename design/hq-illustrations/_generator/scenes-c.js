// Conferences and company events: C1 Agora, C2 Summit, C3 Corporate.
const { W, H, CZ, rng, mix, f, id, lin, rad, glow, sparkle, yOut, calmW, wrap } = require('./lib');
const WHITE = '#FFFFFF';

function shadow(shape, p, dy = 18, op = 0.16) {
  return `<g transform="translate(0 ${dy})" opacity="${op}" filter="url(#bl18)" fill="${p.deep}" stroke="none">${shape.replace(/fill="[^"]*"/g, '').replace(/stroke="[^"]*"/g, '')}</g>${shape}`;
}

// ---------------------------------------------------------------- C1 Agora
function agora(p, seed = 1) {
  const R = rng(seed + 111), defs = [];
  const u = 78; // grid unit: 15 columns
  let b = `<rect width="${W}" height="${H}" fill="${p.light}"/>`;
  b += glow(defs, 585, 1390, 900, WHITE, 0.9);
  let g = '';
  for (let x = 0; x <= W; x += u) g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke-width="${x % (u * 5) === 0 ? 2 : 1.2}"/>`;
  for (let y = 0; y <= H; y += u) g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke-width="${y % (u * 5) === 0 ? 2 : 1.2}"/>`;
  defs.push(lin('gridFade', [[0, WHITE, 1], [0.3, WHITE, 0.45], [0.55, WHITE, 0.3], [0.8, WHITE, 0.6], [1, WHITE, 1]]));
  defs.push(`<mask id="gm"><rect width="${W}" height="${H}" fill="url(#gridFade)"/></mask>`);
  b += `<g stroke="${mix(p.sky, p.deep, 0.22)}" opacity="0.65" mask="url(#gm)">${g}</g>`;
  const gd = id('gd'), gm = id('gm'), ga = id('ga');
  defs.push(lin(gd, [[0, mix(p.deep, WHITE, 0.15)], [1, p.deep]], 0, 0, 1, 1));
  defs.push(lin(gm, [[0, mix(p.mid, WHITE, 0.25)], [1, p.mid]], 0, 0, 1, 1));
  defs.push(lin(ga, [[0, mix(p.accent, WHITE, 0.2)], [1, p.accent]], 0, 0, 1, 1));
  const stripes = id('str');
  defs.push(`<pattern id="${stripes}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="22" height="22" fill="${p.light}"/><rect width="8" height="22" fill="${p.deep}" opacity="0.75"/></pattern>`);
  // Upper composition.
  b += shadow(`<rect x="${u}" y="${u * 2}" width="${u * 4}" height="${u * 4}" fill="url(#${gd})"/>`, p);
  b += shadow(`<rect x="${u * 4}" y="${u * 4}" width="${u * 5}" height="${u * 2}" fill="url(#${gm})" opacity="0.85"/>`, p, 14, 0.12);
  b += shadow(`<circle cx="${u * 11}" cy="${u * 3}" r="${u * 2}" fill="url(#${ga})"/>`, p);
  b += `<path d="M${u * 13} ${u * 1}A${u * 3} ${u * 3} 0 0 1 ${u * 16} ${u * 4}L${u * 13} ${u * 4}Z" fill="${p.sky}"/>`;
  b += `<rect x="${u * 9}" y="${u * 6}" width="${u * 2}" height="${u * 2}" fill="url(#${stripes})"/>`;
  b += `<circle cx="${u * 6}" cy="${u * 1}" r="${u * 0.5}" fill="none" stroke="${p.deep}" stroke-width="5"/>`;
  b += `<path d="M${u * 12} ${u * 7}A${u * 2} ${u * 2} 0 0 1 ${u * 14} ${u * 5}" fill="none" stroke="${p.mid}" stroke-width="8" stroke-linecap="round"/>`;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b += `<circle cx="${u * 1.5 + i * 26}" cy="${u * 7 + j * 26}" r="5" fill="${p.deep}" opacity="0.7"/>`;
  // Lower corners.
  const yb = Math.floor((H - u * 6) / u) * u;
  b += shadow(`<rect x="0" y="${yb + u}" width="${u * 3}" height="${u * 5}" fill="url(#${gm})"/>`, p, 14, 0.12);
  b += shadow(`<path d="M${u * 3} ${yb + u * 6}A${u * 3} ${u * 3} 0 0 1 ${u * 6} ${yb + u * 3}L${u * 6} ${yb + u * 6}Z" fill="url(#${ga})"/>`, p);
  b += `<rect x="${u}" y="${yb - u}" width="${u * 2}" height="${u * 2}" fill="url(#${stripes})" opacity="0.7"/>`;
  b += shadow(`<rect x="${u * 11}" y="${yb + u * 2}" width="${u * 4}" height="${u * 4}" fill="url(#${gd})"/>`, p);
  b += `<circle cx="${u * 11}" cy="${yb + u * 2}" r="${u * 1.5}" fill="none" stroke="${p.accent}" stroke-width="7"/>`;
  b += shadow(`<rect x="${u * 8}" y="${yb + u * 4}" width="${u * 2}" height="${u * 2}" fill="${p.sky}"/>`, p, 10, 0.1);
  b += `<circle cx="${u * 9}" cy="${yb + u * 5}" r="${u * 0.5}" fill="${p.deep}"/>`;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b += `<circle cx="${u * 12.5 + i * 26}" cy="${yb - u * 0.5 + j * 26}" r="5" fill="${p.mid}" opacity="0.8"/>`;
  // Fine plus marks on grid intersections.
  for (let i = 0; i < 26; i++) {
    const x = Math.round(R() * 15) * u, y = Math.round(yOut(R, 0.15) / u) * u;
    b += `<path d="M${x - 9} ${y}H${x + 9}M${x} ${y - 9}V${y + 9}" stroke="${p.deep}" stroke-width="2.4" opacity="${f(0.25 + 0.5 * calmW(y))}"/>`;
  }
  return wrap(defs, b, 0.035);
}

// ---------------------------------------------------------------- C2 Summit
function sphere(defs, x, y, r, c, p, blur = 0) {
  const g = id('sp'), rim = id('rim');
  defs.push(rad(g, [[0, mix(c, WHITE, 0.85), 0.95], [0.35, mix(c, WHITE, 0.5), 0.75], [0.8, c, 0.75], [1, mix(c, p.deep, 0.4), 0.85]], 0.36, 0.3, 0.8));
  defs.push(rad(rim, [[0.7, WHITE, 0], [0.93, WHITE, 0.0], [0.985, WHITE, 0.75], [1, WHITE, 0]], 0.5, 0.5, 0.5));
  const s = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${g})"/>
<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${rim})"/>
<path d="M${f(x - r * 0.72)} ${f(y + r * 0.35)}A${f(r * 0.8)} ${f(r * 0.8)} 0 0 0 ${f(x + r * 0.6)} ${f(y + r * 0.55)}" stroke="${WHITE}" stroke-width="${f(r * 0.05)}" fill="none" opacity="0.45" stroke-linecap="round" filter="url(#bl4)"/>
<ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.42)}" rx="${f(r * 0.24)}" ry="${f(r * 0.14)}" fill="${WHITE}" opacity="0.85" transform="rotate(-35 ${f(x - r * 0.35)} ${f(y - r * 0.42)})" filter="url(#bl${r > 150 ? 8 : 4})"/>`;
  const sh = `<ellipse cx="${f(x + r * 0.15)}" cy="${f(y + r * 0.9)}" rx="${f(r * 0.85)}" ry="${f(r * 0.25)}" fill="${c}" opacity="0.18" filter="url(#bl26)"/>`;
  return blur ? `<g filter="url(#bl${blur})" opacity="0.8">${s}</g>` : sh + s;
}
function summit(p, seed = 2) {
  const R = rng(seed + 122), defs = [];
  defs.push(lin('bgS', [[0, mix(p.sky, WHITE, 0.3)], [0.3, p.light], [0.7, p.light], [1, p.sky]]));
  let b = `<rect width="${W}" height="${H}" fill="url(#bgS)"/>`;
  for (const [x, y, r, c, a] of [[1000, 300, 520, p.mid, 0.4], [120, 520, 380, p.accent, 0.3], [150, 2300, 520, p.accent, 0.35], [1050, 2250, 480, p.mid, 0.35]])
    b += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}" filter="url(#bl130)"/>`;
  b += glow(defs, 585, 1390, 800, WHITE, 0.9);
  // Light ribbons.
  const rb = id('rb');
  defs.push(lin(rb, [[0, WHITE, 0], [0.5, WHITE, 0.85], [1, WHITE, 0]], 0, 0, 1, 0));
  b += `<path d="M-100 760C300 520 700 820 1300 380" stroke="url(#${rb})" stroke-width="70" fill="none" opacity="0.7" filter="url(#bl18)"/>`;
  b += `<path d="M-100 2050C380 2250 760 1900 1300 2120" stroke="url(#${rb})" stroke-width="60" fill="none" opacity="0.7" filter="url(#bl18)"/>`;
  // Concentric arcs.
  for (let i = 0; i < 4; i++) b += `<circle cx="1010" cy="300" r="${380 + i * 46}" fill="none" stroke="${p.deep}" stroke-width="1.6" opacity="${f(0.18 - i * 0.035)}"/>`;
  b += sphere(defs, 360, 180, 70, p.accent, p, 6);
  b += sphere(defs, 1010, 300, 320, p.mid, p);
  b += sphere(defs, 210, 470, 165, p.accent, p);
  b += sphere(defs, 660, 120, 54, p.deep, p);
  b += sphere(defs, 1090, 1500, 46, p.accent, p, 4) + sphere(defs, 60, 1250, 38, p.mid, p, 4);
  b += sphere(defs, 900, 2160, 90, p.accent, p, 8);
  b += sphere(defs, 160, 2330, 300, p.mid, p);
  b += sphere(defs, 920, 2420, 210, p.accent, p);
  b += sphere(defs, 560, 2470, 70, p.deep, p);
  for (let i = 0; i < 12; i++) {
    const y = yOut(R, 0.05), x = R() * W;
    b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + R() * 4)}" fill="${[p.deep, p.accent, WHITE][i % 3]}" opacity="${f(0.5 * calmW(y) + 0.1)}"/>`;
  }
  return wrap(defs, b, 0.035);
}

// ---------------------------------------------------------------- C3 Corporate
function corporate(p, seed = 3) {
  const R = rng(seed + 133), defs = [];
  let b = `<rect width="${W}" height="${H}" fill="${p.light}"/>`;
  b += glow(defs, W + 80, -60, 1200, mix(p.sky, p.mid, 0.3), 0.9);
  b += glow(defs, -100, H + 60, 1200, mix(p.sky, p.mid, 0.3), 0.9);
  b += glow(defs, W, H, 520, mix(p.accent, WHITE, 0.6), 0.5);
  // Diagonal light rays from the upper left.
  const ray = id('ray');
  defs.push(lin(ray, [[0, mix(p.sky, p.mid, 0.25), 0.55], [1, p.sky, 0]], 0, 0, 1, 0));
  for (let i = 0; i < 7; i++) {
    const a = 28 + i * 6.5 + R() * 3, w = 30 + R() * 90;
    b += `<path d="M-60 -60L2400 ${f(-60 - w)}L2400 ${f(-60 + w)}Z" fill="url(#${ray})" transform="rotate(${f(a)} -60 -60)" opacity="${f(0.35 + R() * 0.35)}" filter="url(#bl12)"/>`;
  }
  // Fine diagonal architectural lines bottom left and top right.
  let lines = '';
  for (let i = 0; i < 14; i++) lines += `<line x1="${-200 + i * 46}" y1="${H + 20}" x2="${300 + i * 46}" y2="${H - 500}" />`;
  b += `<g stroke="${p.deep}" stroke-width="1.6" opacity="0.22">${lines}</g>`;
  lines = '';
  for (let i = 0; i < 10; i++) lines += `<line x1="${760 + i * 46}" y1="-20" x2="${1260 + i * 46}" y2="500" />`;
  b += `<g stroke="${p.deep}" stroke-width="1.2" opacity="0.12">${lines}</g>`;
  // Accent line near the top.
  b += `<rect x="117" y="204" width="234" height="7" rx="3.5" fill="${p.deep}"/><rect x="363" y="206.5" width="690" height="2" fill="${p.mid}" opacity="0.5"/><circle cx="1053" cy="207.5" r="6" fill="${p.accent}"/>`;
  b += `<rect x="117" y="${H - 211}" width="936" height="2" fill="${p.mid}" opacity="0.4"/><rect x="819" y="${H - 213.5}" width="234" height="7" rx="3.5" fill="${p.deep}"/>`;
  // Frosted glass panels bottom right and top right.
  const gl = id('gl');
  defs.push(lin(gl, [[0, WHITE, 0.85], [1, mix(p.sky, WHITE, 0.4), 0.55]], 0, 0, 1, 1));
  const panel = (x, y, w, h, a) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x}" y="${y + 24}" width="${w}" height="${h}" rx="28" fill="${p.deep}" opacity="0.12" filter="url(#bl26)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="url(#${gl})" stroke="${mix(p.sky, p.mid, 0.35)}" stroke-width="2.5"/></g>`;
  b += panel(640, 2230, 460, 320, -12) + panel(820, 2050, 320, 220, -12);
  b += `<rect x="845" y="2120" width="160" height="8" rx="4" fill="${p.mid}" opacity="0.7" transform="rotate(-12 845 2120)"/>`;
  b += panel(-80, 360, 300, 200, 12);
  b += `<circle cx="820" cy="2160" r="16" fill="${p.accent}"/>`;
  return wrap(defs, b, 0.03);
}

module.exports = { C1: agora, C2: summit, C3: corporate };
