// Weddings, evening ivory & gold: W1 Champagne, W2 Arche ivoire, W3 Lune doree, W4 Sidi Bou Said dore.
const { W, H, CZ, rng, mix, f, id, lin, rad, glow, sparkle, yOut, calmW, wrap, cloud } = require('./lib');
const WHITE = '#FFFFFF';

function goldDefs(defs, p) {
  const g = id('gold');
  defs.push(lin(g, [[0, p.deep], [0.3, p.accent], [0.5, mix(p.accent, WHITE, 0.65)], [0.7, p.accent], [1, p.deep]], 0, 0, 1, 1));
  return g;
}

function dust(R, n, fillA, fillB, region, pIn = 0.08, rMax = 3) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = region ? region.x + R() * region.w : R() * W;
    const y = region ? region.y + R() * region.h : yOut(R, pIn);
    const w = calmW(y);
    const r = 0.6 + Math.pow(R(), 3) * rMax;
    const op = (0.25 + R() * 0.7) * (0.25 + 0.75 * w);
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${R() < 0.6 ? fillA : fillB}" opacity="${f(op * 100) / 100}"/>`;
  }
  return s;
}

// ---------------------------------------------------------------- W1 Champagne
function champagne(p, seed = 1) {
  const R = rng(seed + 11), defs = [];
  const gold = goldDefs(defs, p);
  defs.push(lin('bg', [[0, mix(p.light, p.sky, 0.55)], [0.28, p.light], [0.7, p.light], [1, mix(p.sky, p.mid, 0.45)]]));
  const bk = id('bk');
  defs.push(rad(bk, [[0, mix(p.accent, WHITE, 0.75), 0.35], [0.78, mix(p.accent, WHITE, 0.3), 0.55], [0.93, p.accent, 0.85], [1, p.accent, 0]]));
  const bkW = id('bkw');
  defs.push(rad(bkW, [[0, WHITE, 0.55], [0.8, WHITE, 0.4], [0.94, WHITE, 0.8], [1, WHITE, 0]]));
  let b = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  b += glow(defs, 230, 260, 1100, mix(p.accent, WHITE, 0.5), 0.5);
  b += glow(defs, 260, 240, 380, WHITE, 0.9);
  b += glow(defs, 1000, 2380, 900, mix(p.mid, p.accent, 0.4), 0.55);
  b += glow(defs, 585, 1390, 700, WHITE, 0.6);
  // Soft light streaks from the upper left.
  const st = id('st');
  defs.push(lin(st, [[0, WHITE, 0], [0.5, WHITE, 0.55], [1, WHITE, 0]], 0, 0, 1, 0));
  for (let i = 0; i < 4; i++) {
    const x = -200 + i * 190, w = 60 + R() * 110;
    b += `<rect x="${f(x)}" y="-400" width="${f(w)}" height="2300" fill="url(#${st})" opacity="${f(0.18 + R() * 0.2)}" transform="rotate(-32 ${f(x)} 0)" filter="url(#bl26)"/>`;
  }
  // Far bokeh, very soft.
  for (let i = 0; i < 34; i++) {
    const y = yOut(R, 0.1), x = R() * W, r = 50 + R() * 140;
    const c = [mix(p.accent, WHITE, 0.25), mix(p.mid, WHITE, 0.3), WHITE, mix(p.accent, WHITE, 0.5)][i % 4];
    b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${f((0.14 + R() * 0.26) * (0.3 + 0.7 * calmW(y)))}" filter="url(#bl26)"/>`;
  }
  // Gold dust.
  b += `<g>${dust(R, 2200, p.accent, p.deep, null, 0.06, 3.2)}</g>`;
  // Near bokeh discs with lens rings.
  for (let i = 0; i < 26; i++) {
    const y = yOut(R, 0.05), x = R() * W, r = 26 + Math.pow(R(), 1.5) * 95;
    const op = (0.45 + R() * 0.45) * (0.2 + 0.8 * calmW(y));
    b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${R() < 0.7 ? bk : bkW})" opacity="${f(op)}" filter="url(#bl${r > 70 ? 4 : 2})"/>`;
  }
  // Champagne bubbles rising from the bottom.
  for (let c = 0; c < 7; c++) {
    let x = 90 + R() * 990, y = H + 10;
    const n = 10 + Math.floor(R() * 12);
    for (let k = 0; k < n; k++) {
      const r = 2.5 + R() * 7 * (1 - k / n);
      y -= 14 + R() * 26 + k * 2.2;
      x += (R() - 0.5) * 9;
      if (y < CZ[1] - 40) break;
      b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${WHITE}" fill-opacity="0.35" stroke="${p.accent}" stroke-width="1.4" opacity="${f(0.85 - k / n * 0.6)}"/>`;
    }
  }
  // Sparkles.
  for (let i = 0; i < 30; i++) {
    const y = yOut(R, 0.06), x = 60 + R() * (W - 120), r = 5 + Math.pow(R(), 2) * 26;
    b += sparkle(x, y, r, R() < 0.5 ? p.deep : p.accent, (0.7 + R() * 0.3) * (0.3 + 0.7 * calmW(y)));
  }
  // Double frame with small corner diamonds.
  b += `<rect x="54" y="54" width="${W - 108}" height="${H - 108}" fill="none" stroke="url(#${gold})" stroke-width="3.2"/>`;
  b += `<rect x="76" y="76" width="${W - 152}" height="${H - 152}" fill="none" stroke="url(#${gold})" stroke-width="1.4" opacity="0.85"/>`;
  for (const [x, y] of [[76, 76], [W - 76, 76], [76, H - 76], [W - 76, H - 76]]) {
    b += `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="${p.light}" stroke="url(#${gold})" stroke-width="2" transform="rotate(45 ${x} ${y})"/>`;
  }
  b += sparkle(585, 54, 16, `url(#${gold})`) + sparkle(585, H - 54, 16, `url(#${gold})`);
  return wrap(defs, b, 0.08);
}

// ---------------------------------------------------------------- W2 Arche ivoire
function arche(p, seed = 2) {
  const R = rng(seed + 22), defs = [];
  const gold = goldDefs(defs, p);
  const x0 = 170, x1 = W - 170, rr = (x1 - x0) / 2, cx = W / 2, spring = 720;
  const open = `M${x0} ${H + 10}L${x0} ${spring}A${rr} ${rr} 0 0 1 ${x1} ${spring}L${x1} ${H + 10}Z`;
  const outline = (d) => `M${x0 - d} ${H + 10}L${x0 - d} ${spring}A${rr + d} ${rr + d} 0 0 1 ${x1 + d} ${spring}L${x1 + d} ${H + 10}`;
  defs.push(`<clipPath id="open"><path d="${open}"/></clipPath>`);
  defs.push(`<filter id="plaster" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="4"/><feColorMatrix type="saturate" values="0"/></filter>`);
  defs.push(lin('wall', [[0, mix(p.light, WHITE, 0.4)], [0.55, p.light], [1, mix(p.light, p.sky, 0.7)]], 0, 0, 0.3, 1));
  const peach = mix(p.sky, '#F2C7A8', 0.45);
  defs.push(lin('skyA', [[0, mix(p.sky, p.mid, 0.35)], [0.3, p.sky], [0.62, peach], [0.8, mix(p.light, peach, 0.35)], [0.86, mix(p.light, WHITE, 0.5)], [1, mix(p.sky, p.mid, 0.3)]], 0, 0, 0, 1, `gradientUnits="userSpaceOnUse" x1="0" y1="${spring - rr}" x2="0" y2="${H}"`));
  let b = `<rect width="${W}" height="${H}" fill="url(#wall)"/>`;
  b += `<rect width="${W}" height="${H}" filter="url(#plaster)" opacity="0.10" style="mix-blend-mode:multiply"/>`;
  // Warm light patch on the wall.
  b += `<path d="M-100 -50 L700 -50 L180 1300 L-100 1300Z" fill="${WHITE}" opacity="0.45" filter="url(#bl60)"/>`;
  // Leaf shadows on the wall (top right).
  let leaves = '';
  for (let i = 0; i < 26; i++) {
    const t = i / 26, x = 1180 - t * 380 + (R() - 0.5) * 40, y = 30 + t * 340 + (R() - 0.5) * 60;
    const L = 70 + R() * 70, a = -130 + R() * 80;
    leaves += `<path d="M0 0Q${L * 0.45} ${-L * 0.18} ${L} 0Q${L * 0.45} ${L * 0.18} 0 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"/>`;
  }
  b += `<g fill="${mix(p.mid, p.deep, 0.45)}" opacity="0.2" filter="url(#bl4)">${leaves}<path d="M1200 0 Q980 180 760 420" stroke="${mix(p.mid, p.deep, 0.35)}" stroke-width="6" fill="none"/></g>`;
  // Inside the arch: evening sky, clouds, sun glow, calm sea.
  let inside = `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#skyA)"/>`;
  const hz = 2050;
  inside += glow(defs, cx, hz, 760, mix(p.accent, '#FFD9B0', 0.4), 0.8);
  inside += glow(defs, cx, hz, 260, WHITE, 0.95);
  for (let i = 0; i < 9; i++) {
    const y = 420 + R() * 1300, x = x0 + R() * (x1 - x0), w = 160 + R() * 320;
    inside += cloud(R, x, y, w * 1.3, R() < 0.5 ? WHITE : mix(peach, WHITE, 0.4), 0.45 + R() * 0.35, mix(p.accent, WHITE, 0.6));
  }
  defs.push(lin('sea', [[0, mix(p.sky, WHITE, 0.3)], [1, mix(p.mid, p.sky, 0.45)]]));
  inside += `<rect x="0" y="${hz}" width="${W}" height="${H - hz}" fill="url(#sea)"/>`;
  for (let i = 0; i < 70; i++) {
    const y = hz + 8 + Math.pow(R(), 1.4) * (H - hz), w = 20 + R() * 160 * (0.4 + (y - hz) / (H - hz));
    const x = cx + (R() - 0.5) * (120 + (y - hz) * 1.4);
    inside += `<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(1.5 + (y - hz) / 140)}" rx="2" fill="${R() < 0.5 ? WHITE : p.accent}" opacity="${f(0.35 + R() * 0.5)}"/>`;
  }
  b += `<g clip-path="url(#open)">${inside}
    <path d="${open}" fill="none" stroke="${mix(p.mid, p.deep, 0.25)}" stroke-width="70" opacity="0.28" filter="url(#bl26)" transform="translate(16 0)"/></g>`;
  // Gold arch lines, drawn twice for depth.
  b += `<path d="${outline(26)}" fill="none" stroke="url(#${gold})" stroke-width="3.4"/>`;
  b += `<path d="${outline(46)}" fill="none" stroke="url(#${gold})" stroke-width="1.4" opacity="0.8"/>`;
  b += `<path d="${outline(26)}" fill="none" stroke="${mix(p.deep, p.mid, 0.3)}" stroke-width="10" opacity="0.08" filter="url(#bl8)" transform="translate(10 14)"/>`;
  b += sparkle(cx, spring - rr - 46, 20, `url(#${gold})`);
  b += dust(R, 260, p.accent, WHITE, { x: x0, y: 200, w: x1 - x0, h: 420 }, 0, 2.4);
  b += dust(R, 200, p.accent, p.deep, { x: 0, y: CZ[1], w: W, h: H - CZ[1] }, 0, 2.2);
  return wrap(defs, b, 0.07);
}

// ---------------------------------------------------------------- W3 Lune doree
function luneDoree(p, seed = 3) {
  const R = rng(seed + 33), defs = [];
  const hz = 1560, mx = 585, my = 520, mr = 215;
  defs.push(lin('skyL', [[0, mix(p.sky, p.mid, 0.35)], [0.45, p.sky], [1, mix(p.light, WHITE, 0.3)]], 0, 0, 0, 1, `gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${hz}"`));
  defs.push(lin('seaL', [[0, mix(p.light, p.sky, 0.4)], [0.5, mix(p.sky, p.mid, 0.3)], [1, mix(p.mid, p.deep, 0.18)]], 0, 0, 0, 1, `gradientUnits="userSpaceOnUse" x1="0" y1="${hz}" x2="0" y2="${H}"`));
  defs.push(rad('moon', [[0, mix(p.accent, WHITE, 0.82)], [0.55, mix(p.accent, WHITE, 0.45)], [0.9, p.accent], [1, mix(p.accent, p.deep, 0.35)]], 0.38, 0.34, 0.7));
  defs.push(`<clipPath id="mc"><circle cx="${mx}" cy="${my}" r="${mr}"/></clipPath>`);
  defs.push(`<filter id="mtex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 ${hx01(p.deep)[0]}  0 0 0 0 ${hx01(p.deep)[1]}  0 0 0 0 ${hx01(p.deep)[2]}  1.4 0 0 0 -0.55"/></filter>`);
  let b = `<rect width="${W}" height="${hz}" fill="url(#skyL)"/>`;
  b += glow(defs, mx, my, 900, mix(p.accent, WHITE, 0.45), 0.55);
  b += glow(defs, mx, my, 420, mix(p.accent, WHITE, 0.6), 0.75);
  // Stars.
  for (let i = 0; i < 160; i++) {
    const x = R() * W, y = R() * (hz - 500);
    const d = Math.hypot(x - mx, y - my);
    if (d < mr + 60) continue;
    b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + Math.pow(R(), 3) * 2.4)}" fill="${R() < 0.5 ? p.deep : WHITE}" opacity="${f((0.2 + R() * 0.6) * calmW(y + 300))}"/>`;
  }
  for (let i = 0; i < 9; i++) {
    const x = 70 + R() * 1030, y = 60 + R() * 520;
    if (Math.hypot(x - mx, y - my) < mr + 80) continue;
    b += sparkle(x, y, 7 + R() * 14, p.deep, 0.55 + R() * 0.35);
  }
  // Moon.
  b += `<circle cx="${mx}" cy="${my}" r="${mr}" fill="url(#moon)"/>`;
  b += `<g clip-path="url(#mc)"><rect x="${mx - mr}" y="${my - mr}" width="${2 * mr}" height="${2 * mr}" filter="url(#mtex)" opacity="0.22"/></g>`;
  b += `<circle cx="${mx}" cy="${my}" r="${mr + 2}" fill="none" stroke="${WHITE}" stroke-width="3" opacity="0.6" filter="url(#bl3)"/>`;
  // Thin clouds crossing the sky.
  for (let i = 0; i < 6; i++) {
    const y = 680 + R() * 700, x = R() * W;
    b += cloud(R, x, y, 260 + R() * 340, WHITE, 0.4 + R() * 0.3, mix(p.accent, WHITE, 0.6));
  }
  // Distant coast.
  b += `<path d="M-20 ${hz}L-20 ${hz - 70}Q120 ${hz - 120} 250 ${hz - 60}Q330 ${hz - 30} 420 ${hz - 14}L480 ${hz}Z" fill="${mix(p.sky, p.mid, 0.55)}" opacity="0.55"/>`;
  b += `<path d="M${W + 20} ${hz}L${W + 20} ${hz - 46}Q1040 ${hz - 84} 930 ${hz - 34}Q860 ${hz - 12} 790 ${hz}Z" fill="${mix(p.sky, p.mid, 0.55)}" opacity="0.45"/>`;
  // Sea.
  b += `<rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#seaL)"/>`;
  for (let i = 0; i < 90; i++) {
    const t = Math.pow(i / 90, 1.6), y = hz + 6 + t * (H - hz);
    const w = 60 + R() * 260 * (0.3 + t), x = R() * W;
    b += `<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(1 + t * 3)}" rx="2" fill="${WHITE}" opacity="${f(0.25 + R() * 0.35)}"/>`;
  }
  // The moon's reflection: a column of gold strokes widening towards the viewer.
  b += `<rect x="${mx - 140}" y="${hz}" width="280" height="${H - hz}" fill="${p.accent}" opacity="0.25" filter="url(#bl40)"/>`;
  for (let i = 0; i < 150; i++) {
    const t = Math.pow(R(), 0.9), y = hz + 4 + t * (H - hz);
    const spread = 60 + t * 260, w = 20 + R() * (40 + t * 220);
    const x = mx + (R() - 0.5) * 2 * spread * (0.4 + R() * 0.6);
    const op = (0.35 + R() * 0.55) * (0.35 + 0.65 * calmW(y));
    b += `<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(1.6 + t * 4.5)}" rx="3" fill="${R() < 0.65 ? p.accent : mix(p.accent, WHITE, 0.6)}" opacity="${f(op)}"/>`;
  }
  for (let i = 0; i < 12; i++) {
    const y = CZ[1] + R() * (H - CZ[1]), x = mx + (R() - 0.5) * 520;
    b += sparkle(x, y, 8 + R() * 16, mix(p.accent, WHITE, 0.5), 0.9);
  }
  return wrap(defs, b, 0.07);
}
function hx01(c) { c = c.replace('#', ''); return [0, 2, 4].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)); }

// ---------------------------------------------------------------- W4 Sidi Bou Said dore
function flowerCluster(R, cx, cy, spread, n, cols, leaf) {
  let s = `<g filter="url(#bl8)" opacity="0.4">`;
  for (let i = 0; i < 6; i++) s += `<ellipse cx="${f(cx + (R() - 0.5) * spread * 1.6)}" cy="${f(cy + (R() - 0.5) * spread)}" rx="${f(spread * (0.3 + R() * 0.3))}" ry="${f(spread * (0.22 + R() * 0.2))}" fill="${i % 2 ? '#7FA77A' : '#97BC8C'}"/>`;
  s += '</g>';
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * spread;
    const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.8;
    if (R() < 0.3) {
      const L = 22 + R() * 22, rot = R() * 360;
      s += `<path d="M0 0Q${f(L / 2)} ${f(-L * 0.32)} ${f(L)} 0Q${f(L / 2)} ${f(L * 0.32)} 0 0Z" fill="${leaf[i % leaf.length]}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"/>`;
      continue;
    }
    const r = 7 + R() * 8, rot = R() * 120, c = cols[Math.floor(R() * cols.length)];
    let fl = '';
    for (let k = 0; k < 3; k++) fl += `<path d="M0 0Q${f(-r * 0.9)} ${f(-r * 0.9)} 0 ${f(-r * 1.6)}Q${f(r * 0.9)} ${f(-r * 0.9)} 0 0Z" transform="rotate(${k * 120})"/>`;
    s += `<g fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${fl}<circle r="${f(r * 0.22)}" fill="#FFF6E0"/></g>`;
  }
  return s;
}
function sidiBou(p, seed = 4) {
  const R = rng(seed + 44), defs = [];
  const hz = 1700;
  const sun = mix(p.sky, '#FFD49A', 0.35);
  defs.push(lin('skyS', [[0, mix(p.sky, sun, 0.4)], [0.5, mix(p.sky, p.light, 0.55)], [1, p.light]], 0, 0, 0, 1, `gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${hz}"`));
  defs.push(lin('seaS', [[0, mix(p.mid, WHITE, 0.35)], [1, mix(p.mid, p.deep, 0.45)]], 0, 0, 0, 1, `gradientUnits="userSpaceOnUse" x1="0" y1="${hz}" x2="0" y2="${H}"`));
  const wallG = id('wl');
  defs.push(lin(wallG, [[0, '#FFFFFF'], [1, mix(p.light, p.sky, 0.25)]], 0, 0, 0, 1));
  const sideG = id('sd');
  defs.push(lin(sideG, [[0, mix(p.light, p.mid, 0.35)], [1, mix(p.light, p.deep, 0.22)]], 0, 0, 0, 1));
  let b = `<rect width="${W}" height="${hz}" fill="url(#skyS)"/>`;
  b += glow(defs, 820, 380, 900, mix(sun, WHITE, 0.2), 0.75);
  b += glow(defs, 820, 380, 220, WHITE, 0.95);
  for (let i = 0; i < 7; i++) {
    const y = 250 + R() * 1100, x = R() * W;
    b += cloud(R, x, y, 260 + R() * 320, R() < 0.5 ? WHITE : mix(p.accent, WHITE, 0.6), 0.4 + R() * 0.3, mix(sun, WHITE, 0.3));
  }
  // Sea and a far cape.
  b += `<rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#seaS)"/>`;
  b += `<path d="M${W + 20} ${hz}L${W + 20} ${hz - 90}Q1020 ${hz - 130} 900 ${hz - 50}Q820 ${hz - 10} 720 ${hz}Z" fill="${mix(p.mid, p.deep, 0.25)}" opacity="0.4"/>`;
  for (let i = 0; i < 80; i++) {
    const t = Math.pow(R(), 1.5), y = hz + 6 + t * 700, w = 30 + R() * 150 * (0.3 + t);
    const x = 820 + (R() - 0.5) * (200 + t * 900);
    b += `<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(1.4 + t * 3)}" rx="2" fill="${R() < 0.6 ? WHITE : sun}" opacity="${f(0.35 + R() * 0.45)}"/>`;
  }
  // The white village stepping down to the bottom edge.
  const blue = p.deep, blueD = mix(p.deep, p.ink, 0.25);
  let v = '';
  const houses = [];
  for (let i = 0; i < 20; i++) {
    const row = i < 7 ? 0 : i < 13 ? 1 : 2, per = row === 0 ? 7 : 6;
    const y = 1985 + row * 135 + R() * 45, w = 140 + R() * 170, h = 140 + R() * 120;
    const x = (i % per) * (W / (per - 0.6)) - 70 + R() * 70;
    houses.push({ x, y, w, h, row });
  }
  houses.sort((a, b2) => a.row - b2.row || a.y - b2.y);
  for (const hs of houses) {
    const { x, y, w, h } = hs, side = 26 + R() * 18;
    v += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(H - y + 20)}" fill="url(#${wallG})"/>`;
    v += `<path d="M${f(x + w)} ${f(y)}l${f(side)} ${f(-side * 0.6)}V${H + 20}h${f(-side)}Z" fill="url(#${sideG})"/>`;
    v += `<path d="M${f(x)} ${f(y)}l${f(side)} ${f(-side * 0.6)}h${f(w)}l${f(-side)} ${f(side * 0.6)}Z" fill="#FFFFFF"/>`;
    v += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="6" fill="${mix(p.light, p.mid, 0.2)}" opacity="0.6"/>`;
    if (R() < 0.3) {
      const dr = Math.min(w * 0.32, 60), dx = x + w * (0.3 + R() * 0.4);
      v += `<path d="M${f(dx - dr)} ${f(y - side * 0.3)}A${f(dr)} ${f(dr * 0.95)} 0 0 1 ${f(dx + dr)} ${f(y - side * 0.3)}Z" fill="#FFFFFF"/><path d="M${f(dx + dr * 0.15)} ${f(y - side * 0.3 - dr * 0.95)}A${f(dr)} ${f(dr * 0.95)} 0 0 1 ${f(dx + dr)} ${f(y - side * 0.3)}H${f(dx + dr * 0.4)}Z" fill="${mix(p.light, p.mid, 0.35)}" opacity="0.7"/>`;
    }
    // Arched windows and doors in blue-grey.
    const nW = 1 + Math.floor(R() * 2);
    for (let k = 0; k < nW; k++) {
      const ww = 34 + R() * 14, wx = x + (k + 0.6) * (w / (nW + 0.4)) - ww / 2, wy = y + 40 + R() * 30, wh = ww * 1.5;
      v += `<path d="M${f(wx)} ${f(wy + wh)}V${f(wy + ww / 2)}A${f(ww / 2)} ${f(ww / 2)} 0 0 1 ${f(wx + ww)} ${f(wy + ww / 2)}V${f(wy + wh)}Z" fill="${blue}"/><path d="M${f(wx + ww / 2)} ${f(wy + 4)}V${f(wy + wh)}" stroke="${blueD}" stroke-width="2" opacity="0.5"/>`;
    }
  }
  b += v;
  // Terrace parapet in the foreground, with a blue door on the left.
  b += `<path d="M-10 2420H${W + 10}V${H + 10}H-10Z" fill="url(#${wallG})"/><rect x="-10" y="2410" width="${W + 20}" height="16" fill="#FFFFFF"/><rect x="-10" y="2426" width="${W + 20}" height="10" fill="${mix(p.light, p.mid, 0.4)}" opacity="0.6"/>`;
  // Bougainvillea, lower corners and draping from the top corners.
  const cols = [p.accent, mix(p.accent, '#C8507A', 0.45), mix(p.accent, WHITE, 0.35), mix(p.accent, '#D9628E', 0.25)];
  const leaf = ['#8DB48A', '#6E9C6E', '#A9C79A'];
  let fl = '';
  for (const [cx, cy, s, n] of [[40, 2330, 230, 420], [W - 40, 2350, 230, 420], [130, 2470, 170, 220], [W - 140, 2480, 160, 200]]) fl += flowerCluster(R, cx, cy, s, n, cols, leaf);
  // Draping vines from the top corners.
  for (const side of [0, 1]) {
    const sx = side ? W + 20 : -20;
    let path = `M${sx} -20`, px = sx, py = -20;
    for (let k = 0; k < 7; k++) {
      const nx = side ? W - 40 - k * 48 - R() * 30 : 40 + k * 48 + R() * 30, ny = 30 + k * 60 + R() * 40;
      path += `Q${f((px + nx) / 2)} ${f(ny + 40)} ${f(nx)} ${f(ny)}`;
      fl += flowerCluster(R, nx, ny, 80 + R() * 40, 70, cols, leaf);
      px = nx; py = ny;
    }
    fl = `<path d="${path}" fill="none" stroke="#7A8F64" stroke-width="5" opacity="0.6"/>` + fl;
    fl += flowerCluster(R, side ? W - 30 : 30, 120, 200, 300, cols, leaf);
  }
  b += `<g opacity="0.97">${fl}</g>`;
  // Falling petals around the edges.
  for (let i = 0; i < 40; i++) {
    const y = yOut(R, 0.1), x = R() < 0.5 ? R() * 260 : W - R() * 260, r = 6 + R() * 7;
    b += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.6)}" fill="${cols[i % cols.length]}" transform="rotate(${f(R() * 180)} ${f(x)} ${f(y)})" opacity="${f(0.6 + R() * 0.3)}" ${R() < 0.4 ? 'filter="url(#bl3)"' : ''}/>`;
  }
  return wrap(defs, b, 0.06);
}

module.exports = { W1: champagne, W2: arche, W3: luneDoree, W4: sidiBou };
