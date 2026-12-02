// Parties and birthdays: P1 Confetti, P2 Ballons.
const { W, H, CZ, rng, mix, f, id, lin, rad, glow, sparkle, yOut, calmW, wrap, cloud } = require('./lib');
const WHITE = '#FFFFFF';

// ---------------------------------------------------------------- P1 Confetti
function confettiPiece(R, x, y, s, c) {
  const rot = R() * 360, sx = 0.25 + Math.abs(Math.cos(R() * Math.PI)) * 0.75, k = R();
  const hi = mix(c, WHITE, 0.35), lo = mix(c, '#000000', 0.12);
  let shape;
  if (k < 0.42) shape = `<rect x="${f(-s)}" y="${f(-s * 0.55)}" width="${f(2 * s)}" height="${f(1.1 * s)}" rx="${f(s * 0.12)}" fill="${c}"/><rect x="${f(-s)}" y="${f(-s * 0.55)}" width="${f(2 * s)}" height="${f(0.4 * s)}" rx="${f(s * 0.12)}" fill="${hi}" opacity="0.6"/>`;
  else if (k < 0.66) shape = `<circle r="${f(s * 0.7)}" fill="${c}"/><circle cx="${f(-s * 0.2)}" cy="${f(-s * 0.2)}" r="${f(s * 0.3)}" fill="${hi}" opacity="0.6"/>`;
  else if (k < 0.8) shape = `<path d="M0 ${f(-s)}L${f(s * 0.9)} ${f(s * 0.6)}L${f(-s * 0.9)} ${f(s * 0.6)}Z" fill="${c}"/>`;
  else {
    let d = `M${f(-s * 2)} 0`;
    for (let i = 0; i < 4; i++) d += `q${f(s * 0.5)} ${f(i % 2 ? s * 0.9 : -s * 0.9)} ${f(s)} 0`;
    shape = `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(s * 0.42)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${lo}" stroke-width="${f(s * 0.12)}" stroke-linecap="round" opacity="0.4" transform="translate(0 ${f(s * 0.12)})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(sx * 100) / 100} 1)">${shape}</g>`;
}
function confetti(p, seed = 1) {
  const R = rng(seed + 88), defs = [];
  let b = `<rect width="${W}" height="${H}" fill="${p.light}"/>`;
  const clouds = [[150, 220, 520, p.sky, 0.9], [1000, 120, 460, p.mid, 0.8], [700, 560, 300, mix(p.accent, WHITE, 0.55), 0.55],
    [1050, 2380, 560, p.sky, 0.9], [160, 2280, 460, p.mid, 0.8], [520, 2560, 380, mix(p.accent, WHITE, 0.55), 0.6]];
  for (const [x, y, r, c, a] of clouds) b += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.85}" fill="${c}" opacity="${a}" filter="url(#bl90)"/>`;
  b += glow(defs, 585, 1390, 760, WHITE, 0.8);
  const cols = [p.deep, p.accent, mix(p.sky, p.deep, 0.45), mix(p.mid, p.deep, 0.35), mix(p.accent, '#FFD36B', 0.45), mix(p.deep, WHITE, 0.35)];
  // Three depths: far (small, soft), sharp, near (large, out of focus).
  let far = '', mid = '', near = '';
  for (let i = 0; i < 160; i++) {
    const y = yOut(R, 0.1), x = R() * W, w = calmW(y);
    if (R() > 0.2 + 0.8 * w) continue;
    far += confettiPiece(R, x, y, 7 + R() * 6, cols[i % cols.length]);
  }
  for (let i = 0; i < 170; i++) {
    const y = yOut(R, 0.08), x = R() * W, w = calmW(y);
    if (R() > 0.15 + 0.85 * w) continue;
    mid += confettiPiece(R, x, y, 12 + R() * 12, cols[(i * 7) % cols.length]);
  }
  for (let i = 0; i < 16; i++) {
    const top = i % 2 === 0, y = top ? R() * 360 : H - R() * 340, x = R() < 0.5 ? R() * 300 : W - R() * 300;
    near += confettiPiece(R, x, y, 34 + R() * 26, cols[i % cols.length]);
  }
  b += `<g filter="url(#bl3)" opacity="0.55">${far}</g><g>${mid}</g><g filter="url(#bl8)" opacity="0.85">${near}</g>`;
  for (let i = 0; i < 14; i++) {
    const y = yOut(R, 0), x = R() * W;
    b += sparkle(x, y, 10 + R() * 16, [p.deep, p.accent][i % 2], 0.8);
  }
  return wrap(defs, b, 0.05);
}

// ---------------------------------------------------------------- P2 Ballons
function balloonGrad(defs, c, ink) {
  const g = id('bal');
  defs.push(rad(g, [[0, mix(c, WHITE, 0.7)], [0.25, mix(c, WHITE, 0.25)], [0.7, c], [1, mix(c, ink, 0.28)]], 0.34, 0.28, 0.85));
  return g;
}
function balloon(R, x, y, r, g, c, p, stringLen = 520, tilt = 0) {
  const d = `M0 ${f(-r * 1.12)}C${f(r * 1.12)} ${f(-r * 1.12)} ${f(r * 1.04)} ${f(r * 0.55)} 0 ${f(r * 1.15)}C${f(-r * 1.04)} ${f(r * 0.55)} ${f(-r * 1.12)} ${f(-r * 1.12)} 0 ${f(-r * 1.12)}Z`;
  let str = `M0 ${f(r * 1.26)}`;
  const seg = 6;
  for (let i = 1; i <= seg; i++) str += `Q${f((i % 2 ? 1 : -1) * r * 0.22)} ${f(r * 1.26 + (i - 0.5) * stringLen / seg)} 0 ${f(r * 1.26 + i * stringLen / seg)}`;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(tilt)})">
<path d="${str}" fill="none" stroke="${mix(p.deep, WHITE, 0.35)}" stroke-width="2.4" opacity="0.7"/>
<path d="M${f(-r * 0.09)} ${f(r * 1.27)}L${f(r * 0.09)} ${f(r * 1.27)}L0 ${f(r * 1.1)}Z" fill="${mix(c, p.ink, 0.15)}"/>
<path d="${d}" fill="url(#${g})"/>
<ellipse cx="${f(-r * 0.38)}" cy="${f(-r * 0.5)}" rx="${f(r * 0.16)}" ry="${f(r * 0.32)}" fill="${WHITE}" opacity="0.75" transform="rotate(28 ${f(-r * 0.38)} ${f(-r * 0.5)})" filter="url(#bl3)"/>
<ellipse cx="${f(-r * 0.2)}" cy="${f(-r * 0.78)}" rx="${f(r * 0.07)}" ry="${f(r * 0.05)}" fill="${WHITE}" opacity="0.9"/>
<path d="M${f(r * 0.55)} ${f(r * 0.1)}Q${f(r * 0.62)} ${f(r * 0.55)} ${f(r * 0.25)} ${f(r * 0.9)}" stroke="${WHITE}" stroke-width="${f(r * 0.05)}" fill="none" opacity="0.3" stroke-linecap="round"/>
</g>`;
}
function ballons(p, seed = 2) {
  const R = rng(seed + 99), defs = [];
  defs.push(lin('skyB', [[0, mix(p.sky, WHITE, 0.35)], [0.35, p.light], [1, mix(p.light, p.sky, 0.35)]]));
  let b = `<rect width="${W}" height="${H}" fill="url(#skyB)"/>`;
  b += glow(defs, 300, 250, 700, WHITE, 0.8);
  for (const [x, y, w] of [[260, 420, 420], [900, 760, 360], [200, 1900, 380], [960, 1500, 300]]) b += cloud(R, x, y, w, WHITE, 0.85, WHITE);
  const cols = [p.mid, p.deep, p.accent, mix(p.sky, p.mid, 0.4), mix(p.light, p.sky, 0.5)];
  const grads = cols.map((c) => balloonGrad(defs, c, p.ink));
  const B = (x, y, r, k, len, tilt, blur) => {
    const s = balloon(R, x, y, r, grads[k % cols.length], cols[k % cols.length], p, len, tilt);
    return blur ? `<g filter="url(#bl${blur})" opacity="0.75">${s}</g>` : s;
  };
  // Far, blurred balloons for depth.
  b += B(760, 330, 60, 3, 260, 6, 6) + B(420, 2080, 55, 0, 300, -5, 6) + B(1080, 1880, 50, 2, 260, 4, 6) + B(110, 560, 48, 1, 240, -4, 6);
  // Top right cluster drifting away.
  b += B(1030, 150, 120, 0, 520, 10) + B(880, 300, 95, 2, 420, 4) + B(1110, 420, 85, 4, 360, 14);
  // Top left single.
  b += B(160, 230, 105, 1, 460, -8);
  // Side balloons at mid height, half out of frame.
  b += B(-10, 1500, 120, 2, 600, -6) + B(W + 20, 1160, 110, 3, 600, 8);
  // Bottom cluster rising from the edge.
  const bot = [[120, 2330, 150, 0], [330, 2440, 135, 2], [560, 2380, 125, 4], [770, 2460, 145, 1], [990, 2320, 150, 3], [450, 2230, 110, 1], [860, 2210, 105, 0], [210, 2140, 90, 3], [1080, 2120, 95, 2]];
  bot.sort((a, c) => a[1] - c[1]);
  for (const [x, y, r, k] of bot) b += B(x, y, r, k, 520, (R() - 0.5) * 16);
  for (let i = 0; i < 18; i++) {
    const y = yOut(R, 0), x = R() * W;
    b += sparkle(x, y, 8 + R() * 14, [p.deep, p.accent, WHITE][i % 3], 0.75);
  }
  return wrap(defs, b, 0.04);
}

module.exports = { P1: confetti, P2: ballons };
