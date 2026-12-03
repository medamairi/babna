// Engagement, henna and daytime: J1 Lagune, J2 Olivier, J7 Semaine de fete.
const { W, H, CZ, rng, mix, f, id, lin, rad, glow, sparkle, yOut, calmW, wrap, cloud } = require('./lib');
const WHITE = '#FFFFFF';

// Smooth closed band whose top edge is a gentle wave.
function waveEdge(R, y, amp, n, phase) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = -60 + (i / n) * (W + 120);
    pts.push([x, y + Math.sin(i * 1.7 + phase) * amp + (R() - 0.5) * amp * 0.8]);
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
    d += `C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`;
  }
  return { d, pts };
}

// ---------------------------------------------------------------- J1 Lagune
function lagune(p, seed = 1) {
  const R = rng(seed + 55), defs = [];
  const sand = mix(p.light, '#F1E2C4', 0.55);
  defs.push(lin('water', [[0, mix(p.light, p.sky, 0.35)], [0.35, mix(p.sky, WHITE, 0.25)], [0.7, mix(p.sky, p.mid, 0.4)], [1, mix(p.mid, p.deep, 0.35)]]));
  defs.push(`<filter id="caus" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse"><feTurbulence type="turbulence" baseFrequency="0.0065 0.011" numOctaves="2" seed="${seed * 7}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -5 0 0 0 1.05"/><feGaussianBlur stdDeviation="1.2"/></filter>`);
  defs.push(lin('causMask', [[0, WHITE, 0.15], [0.3, WHITE, 0.25], [0.55, WHITE, 0.12], [0.8, WHITE, 0.7], [1, WHITE, 0.9]]));
  defs.push(`<mask id="cm"><rect width="${W}" height="${H}" fill="url(#causMask)"/></mask>`);
  let b = `<rect width="${W}" height="${H}" fill="url(#water)"/>`;
  // Sand bank at the top with a wet edge and foam.
  const sb = waveEdge(R, 210, 28, 7, 0.4);
  const sandPath = `M-60 -60H${W + 60}V${f(sb.pts[sb.pts.length - 1][1])}` + sb.d.replace(/^M[^C]+/, '').split('C').reverse().join('') ;
  b += `<path d="M-60 -60H${W + 60}V260L-60 260Z" fill="none"/>`;
  b += `<path d="${sb.d}L${W + 60} -60L-60 -60Z" fill="${sand}"/>`;
  b += `<path d="${sb.d}" fill="none" stroke="${mix(sand, p.mid, 0.25)}" stroke-width="40" opacity="0.5" filter="url(#bl12)" transform="translate(0 16)"/>`;
  b += `<path d="${sb.d}" fill="none" stroke="${WHITE}" stroke-width="10" opacity="0.9" filter="url(#bl3)" transform="translate(0 30)"/>`;
  b += `<path d="${sb.d}" fill="none" stroke="${WHITE}" stroke-width="3" opacity="0.7" transform="translate(0 52)"/>`;
  // Sand ripples.
  for (let i = 0; i < 14; i++) {
    const y = 30 + i * 12 + R() * 6, x = R() * W;
    b += `<path d="M${f(x - 200)} ${f(y)}q100 ${f(-6 - R() * 6)} 200 0t200 0" fill="none" stroke="${mix(sand, '#D9C49C', 0.6)}" stroke-width="2" opacity="0.35"/>`;
  }
  // Caustic light network.
  b += `<g mask="url(#cm)"><rect y="200" width="${W}" height="${H - 200}" filter="url(#caus)" opacity="0.55"/></g>`;
  // Sun haze top right and glints.
  b += glow(defs, 960, 330, 700, WHITE, 0.75);
  for (let i = 0; i < 60; i++) {
    const a = R() * Math.PI * 2, d = Math.pow(R(), 0.6) * 520, x = 960 + Math.cos(a) * d, y = 380 + Math.sin(a) * d * 0.8;
    if (y < 280) continue;
    b += sparkle(x, y, 4 + Math.pow(R(), 3) * 18, WHITE, 0.5 + R() * 0.5);
  }
  // Ripple lines in the upper water.
  for (let i = 0; i < 16; i++) {
    const y = yOut(R, 0.25, 300, CZ[1]), x = R() * W, w = 120 + R() * 260;
    b += `<path d="M${f(x)} ${f(y)}q${f(w / 4)} -10 ${f(w / 2)} 0t${f(w / 2)} 0" fill="none" stroke="${WHITE}" stroke-width="3" opacity="${f(0.25 + 0.4 * calmW(y))}"/>`;
  }
  // Layered wave bands rising from the bottom.
  const bands = [
    [1990, mix(p.sky, p.mid, 0.25), 0.55], [2110, mix(p.sky, p.mid, 0.5), 0.7], [2225, p.mid, 0.82],
    [2330, mix(p.mid, p.deep, 0.3), 0.9], [2430, mix(p.mid, p.deep, 0.55), 1],
  ];
  bands.forEach(([y, c, op], k) => {
    const e = waveEdge(R, y, 22 + k * 5, 6, k * 1.3 + seed);
    const g = id('wb');
    defs.push(lin(g, [[0, mix(c, WHITE, 0.12)], [1, mix(c, p.deep, 0.12)]]));
    b += `<path d="${e.d}V${H + 40}H-60Z" fill="${p.deep}" opacity="0.12" filter="url(#bl18)" transform="translate(0 -18)"/>`;
    b += `<path d="${e.d}V${H + 40}H-60Z" fill="url(#${g})" opacity="${op}"/>`;
    b += `<path d="${e.d}" fill="none" stroke="${WHITE}" stroke-width="9" opacity="0.85" filter="url(#bl3)"/>`;
    b += `<path d="${e.d}" fill="none" stroke="${WHITE}" stroke-width="2.5" opacity="0.95"/>`;
    // Foam bubbles along the crest.
    for (let i = 0; i < 70; i++) {
      const t = R(), seg = Math.min(e.pts.length - 2, Math.floor(t * (e.pts.length - 1)));
      const [x0, y0] = e.pts[seg], [x1, y1] = e.pts[seg + 1], u = t * (e.pts.length - 1) - seg;
      const s = (1 - Math.cos(u * Math.PI)) / 2;
      b += `<circle cx="${f(x0 + (x1 - x0) * u)}" cy="${f(y0 + (y1 - y0) * s + 6 + R() * 22)}" r="${f(1.5 + R() * 4)}" fill="${WHITE}" opacity="${f(0.4 + R() * 0.5)}"/>`;
    }
  });
  b += `<g mask="url(#cm)"><rect y="2000" width="${W}" height="${H - 2000}" filter="url(#caus)" opacity="0.4"/></g>`;
  return wrap(defs, b, 0.05);
}

// ---------------------------------------------------------------- J2 Olivier
function leaf(L, w, cTop, cBot, rib, c = 0) {
  const tx = L, ty = c * L;
  return `<path d="M0 0C${f(L * 0.25)} ${f(-w * 1.1)} ${f(L * 0.7)} ${f(-w * 0.9 + ty * 0.6)} ${f(tx)} ${f(ty)}Q${f(L * 0.5)} ${f(ty * 0.5)} 0 0Z" fill="${cTop}"/><path d="M0 0C${f(L * 0.25)} ${f(w * 1.1)} ${f(L * 0.7)} ${f(w * 0.9 + ty * 0.6)} ${f(tx)} ${f(ty)}Q${f(L * 0.5)} ${f(ty * 0.5)} 0 0Z" fill="${cBot}"/><path d="M${f(L * 0.04)} 0Q${f(L * 0.5)} ${f(ty * 0.45)} ${f(tx * 0.96)} ${f(ty * 0.96)}" stroke="${rib}" stroke-width="${f(Math.max(1.2, w * 0.08))}" fill="none" opacity="0.6"/>`;
}
function branch(R, p, pts, scale, defs) {
  // pts: control points of the stem (cubic chain).
  const olive = id('ol');
  defs.push(rad(olive, [[0, mix(p.accent, WHITE, 0.45)], [0.45, p.accent], [1, mix(p.accent, '#000000', 0.25)]], 0.35, 0.3, 0.75));
  let stem = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i + 2 < pts.length + 1; i += 3) stem += `C${pts.slice(i, i + 3).map(([x, y]) => `${f(x)} ${f(y)}`).join(' ')}`;
  // Sample the stem.
  const samples = [];
  for (let i = 1; i + 2 < pts.length + 1; i += 3) {
    const [a, b1, c, d] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, u = 1 - t;
      const x = u * u * u * a[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
      const y = u * u * u * a[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
      samples.push([x, y]);
    }
  }
  const top = mix(p.mid, p.deep, 0.55), bot = mix(p.mid, p.light, 0.45), rib = mix(p.light, p.mid, 0.3);
  let leaves = '', olives = '';
  const step = 4;
  for (let i = step; i < samples.length - 1; i += step + Math.floor(R() * 3)) {
    const [x, y] = samples[i], [x2, y2] = samples[Math.min(samples.length - 1, i + 2)];
    const ang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    const tt = i / samples.length;
    for (const side of [-1, 1]) {
      if (R() < 0.25) continue;
      const L = (170 + R() * 140) * scale * (1 - tt * 0.3), w = L * (0.12 + R() * 0.06);
      const a = ang + side * (18 + R() * 55);
      const flip = R() < 0.4, tone = R() * 0.25;
      leaves += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${leaf(L, w, mix(flip ? bot : top, p.light, tone), mix(flip ? top : bot, p.light, tone), rib, side * (0.05 + R() * 0.12))}</g>`;
    }
    if (R() < 0.22 && tt > 0.1) {
      const side = R() < 0.5 ? -1 : 1, a = (ang + side * 70) * Math.PI / 180, d = 40 * scale;
      for (let k = 0; k < 1 + Math.floor(R() * 3); k++) {
        const ox = x + Math.cos(a) * d + (R() - 0.5) * 40 * scale, oy = y + Math.sin(a) * d + (R() - 0.5) * 30 * scale;
        const rr = (20 + R() * 8) * scale;
        olives += `<path d="M${f(x)} ${f(y)}Q${f((x + ox) / 2)} ${f(oy - 10)} ${f(ox)} ${f(oy - rr)}" stroke="${mix(p.deep, p.mid, 0.3)}" stroke-width="${f(2.5 * scale)}" fill="none"/>`;
        olives += `<ellipse cx="${f(ox)}" cy="${f(oy)}" rx="${f(rr * 0.8)}" ry="${f(rr)}" fill="url(#${olive})" transform="rotate(${f((R() - 0.5) * 60)} ${f(ox)} ${f(oy)})"/>`;
        olives += `<ellipse cx="${f(ox - rr * 0.25)}" cy="${f(oy - rr * 0.35)}" rx="${f(rr * 0.18)}" ry="${f(rr * 0.3)}" fill="${WHITE}" opacity="0.55"/>`;
      }
    }
  }
  const stemC = mix(p.deep, '#6B5A43', 0.35);
  return { stem: `<path d="${stem}" stroke="${stemC}" stroke-width="${f(9 * scale)}" fill="none" stroke-linecap="round"/>`, leaves, olives };
}
function olivier(p, seed = 2) {
  const R = rng(seed + 66), defs = [];
  defs.push(rad('bgO', [[0, mix(p.light, WHITE, 0.5)], [0.6, p.light], [1, p.sky]], 0.4, 0.45, 0.85));
  let b = `<rect width="${W}" height="${H}" fill="url(#bgO)"/>`;
  b += glow(defs, 300, 900, 800, WHITE, 0.6);
  // Dappled light.
  for (let i = 0; i < 26; i++) {
    const x = R() * W, y = R() * H;
    b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(40 + R() * 120)}" fill="${R() < 0.6 ? WHITE : p.sky}" opacity="${f(0.2 + R() * 0.3)}" filter="url(#bl40)"/>`;
  }
  const main = [[1260, 2620], [1100, 2350], [900, 2200], [960, 1800], [1020, 1450], [880, 1150], [960, 820], [1030, 520], [930, 300], [870, 80]];
  const m = branch(R, p, main, 1.25, defs);
  // Soft shadow of the branch on the background.
  b += `<g transform="translate(-50 60)" opacity="0.16" filter="url(#bl18)" fill="${p.deep}"><path d="${m.stem.match(/d="([^"]+)"/)[1]}" stroke="${p.deep}" stroke-width="12" fill="none"/>${m.leaves.replace(/fill="[^"]+"/g, '')}</g>`;
  // Side twig along the bottom.
  const low = [[1180, 2400], [900, 2380], [620, 2520], [300, 2440]];
  const l2 = branch(R, p, low, 0.95, defs);
  b += `<g>${l2.stem}${l2.leaves}${l2.olives}</g>`;
  b += `<g>${m.stem}${m.leaves}${m.olives}</g>`;
  // Blurred second branch top left for depth.
  const tl = [[-120, 120], [120, 160], [260, 330], [430, 420]];
  const t2 = branch(R, p, tl, 1.1, defs);
  b += `<g filter="url(#bl12)" opacity="0.7">${t2.stem}${t2.leaves}${t2.olives}</g>`;
  // A few falling leaves.
  const top = mix(p.mid, p.deep, 0.5), bot = mix(p.mid, p.light, 0.45);
  for (let i = 0; i < 6; i++) {
    const x = 60 + R() * 500, y = yOut(R, 0.15), L = 70 + R() * 60;
    b += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(R() * 360)})" ${R() < 0.5 ? 'filter="url(#bl4)"' : ''} opacity="0.85">${leaf(L, L * 0.15, top, bot, p.light)}</g>`;
  }
  return wrap(defs, b, 0.06);
}

// ---------------------------------------------------------------- J7 Semaine de fete
function semaine(p, seed = 3) {
  const R = rng(seed + 77), defs = [];
  let b = `<rect width="${W}" height="${H}" fill="${p.light}"/>`;
  const blobs = [
    [180, 160, 520, p.sky, 0.95], [880, 80, 480, p.accent, 0.55], [1050, 520, 380, p.mid, 0.35], [520, 300, 340, mix(p.mid, WHITE, 0.4), 0.45],
    [120, 2420, 560, p.mid, 0.4], [700, 2500, 520, p.sky, 0.95], [1100, 2200, 420, p.accent, 0.5], [420, 2180, 300, mix(p.deep, WHITE, 0.6), 0.35],
  ];
  for (const [x, y, r, c, a] of blobs) b += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.82}" fill="${c}" opacity="${a}" filter="url(#bl90)"/>`;
  b += glow(defs, 585, 1390, 760, WHITE, 0.85);
  // Glass discs.
  const gl = id('gl');
  defs.push(lin(gl, [[0, WHITE, 0.75], [1, WHITE, 0.1]], 0, 0, 1, 1));
  for (const [x, y, r] of [[930, 330, 150], [210, 2230, 120], [1040, 2430, 70]]) {
    b += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${gl})" stroke="${WHITE}" stroke-width="2.5" opacity="0.8"/>`;
  }
  // Groups of thin wavy lines.
  const waves = (y0, n, amp, len, col, phase) => {
    let s = '';
    for (let k = 0; k < n; k++) {
      let d = `M-40 ${f(y0 + k * 22)}`;
      for (let x = -40; x <= W + 40; x += 20) d += `L${x} ${f(y0 + k * 22 + Math.sin(x / len + phase + k * 0.25) * amp)}`;
      s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" opacity="${f(0.55 - k * 0.08)}"/>`;
    }
    return s;
  };
  b += waves(470, 5, 26, 120, p.deep, seed);
  b += waves(2240, 5, 30, 140, p.mid, seed + 2);
  // Dot matrices.
  const dots = (x0, y0, cols, rows, gap, col) => {
    let s = '';
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += `<circle cx="${x0 + i * gap}" cy="${y0 + j * gap}" r="4.2" fill="${col}"/>`;
    return `<g opacity="0.45">${s}</g>`;
  };
  b += dots(820, 140, 7, 4, 30, p.deep) + dots(90, 2340, 6, 5, 30, p.mid);
  // Floating dots, small circles, sparkles.
  for (let i = 0; i < 70; i++) {
    const y = yOut(R, 0.06), x = R() * W, r = 3 + Math.pow(R(), 2.5) * 14;
    const c = [p.deep, p.mid, p.accent][i % 3];
    b += R() < 0.75
      ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${f((0.35 + R() * 0.5) * calmW(y))}"/>`
      : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2)}" fill="none" stroke="${c}" stroke-width="2.4" opacity="${f(0.5 * calmW(y))}"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const y = yOut(R, 0), x = R() * W;
    b += sparkle(x, y, 10 + R() * 18, [p.deep, p.mid][i % 2], 0.7);
  }
  return wrap(defs, b, 0.05);
}

module.exports = { J1: lagune, J2: olivier, J7: semaine };
