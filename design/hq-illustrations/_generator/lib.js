// Shared helpers for the Babna HQ illustration generator (pure SVG, rendered by Chromium).
const W = 1170, H = 2532;
// Calm zone: the frosted arch door and the text card sit here (25% to 85% of the height).
const CZ = [Math.round(H * 0.25), Math.round(H * 0.85)];

function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const hx = (c) => { c = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); };
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const f = (n) => Math.round(n * 10) / 10;

let uid = 0;
const id = (p) => `${p}${++uid}`;

function blur(sd) { return `<filter id="bl${sd}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${sd}"/></filter>`; }
const BLURS = [2, 3, 4, 6, 8, 12, 18, 26, 40, 60, 90, 130].map(blur).join('');

const GRAIN = `<filter id="grain" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="7" stitchTiles="stitch"/>
<feColorMatrix type="saturate" values="0"/></filter>`;

function lin(gid, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = '') {
  const xy = /userSpaceOnUse/.test(extra) ? '' : `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
  return `<linearGradient id="${gid}" ${xy} ${extra}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
}
function rad(gid, stops, cx = 0.5, cy = 0.5, r = 0.5, extra = '') {
  return `<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r}" ${extra}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
}
// A soft radial glow (user space).
function glow(defs, x, y, r, c, a = 1) {
  const g = id('gw');
  defs.push(`<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="0.45" stop-color="${c}" stop-opacity="${a * 0.45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${g})"/>`;
}
// Four-point sparkle.
function sparkle(x, y, r, fill, op = 1) {
  const k = r * 0.16;
  return `<path d="M${f(x)} ${f(y - r)}Q${f(x + k)} ${f(y - k)} ${f(x + r)} ${f(y)}Q${f(x + k)} ${f(y + k)} ${f(x)} ${f(y + r)}Q${f(x - k)} ${f(y + k)} ${f(x - r)} ${f(y)}Q${f(x - k)} ${f(y - k)} ${f(x)} ${f(y - r)}Z" fill="${fill}" opacity="${f(op * 100) / 100}"/>`;
}
// Random y outside the calm zone most of the time.
function yOut(R, pIn = 0.12, top = 0, bottom = H) {
  const r = R();
  if (r < pIn) return CZ[0] + R() * (CZ[1] - CZ[0]);
  const topSpan = CZ[0] - top, botSpan = bottom - CZ[1];
  const t = R() * (topSpan + botSpan);
  return t < topSpan ? top + t : CZ[1] + (t - topSpan);
}
// Weight falling to 0 inside the calm zone, 1 at the edges.
function calmW(y) {
  if (y < CZ[0]) return 1;
  if (y > CZ[1]) return 1;
  const m = (CZ[0] + CZ[1]) / 2, h = (CZ[1] - CZ[0]) / 2;
  return Math.pow(Math.abs(y - m) / h, 3);
}

// A soft layered cloud made of overlapping blurred puffs.
function cloud(R, x, y, w, col, op = 0.6, hi = '#FFFFFF') {
  let s = '';
  const n = 5 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, rx = w * (0.18 + R() * 0.2), ry = rx * (0.28 + R() * 0.22);
    s += `<ellipse cx="${f(x + t * w * 0.9)}" cy="${f(y - ry * 0.4 - R() * ry * 0.6 * (1 - Math.abs(t) * 2))}" rx="${f(rx)}" ry="${f(ry)}" fill="${col}"/>`;
  }
  s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.62)}" ry="${f(w * 0.05)}" fill="${col}"/>`;
  return `<g opacity="${f(op * 100) / 100}" filter="url(#bl${w > 300 ? 12 : 8})">${s}<ellipse cx="${f(x - w * 0.1)}" cy="${f(y - w * 0.1)}" rx="${f(w * 0.3)}" ry="${f(w * 0.06)}" fill="${hi}" opacity="0.7"/></g>`;
}

function wrap(defs, body, grainOp = 0.07) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice">
<defs>${BLURS}${GRAIN}${defs.join('\n')}</defs>
${body}
<rect width="${W}" height="${H}" filter="url(#grain)" opacity="${grainOp}" style="mix-blend-mode:soft-light"/>
</svg>`;
}

module.exports = { W, H, CZ, rng, mix, f, id, lin, rad, glow, sparkle, yOut, calmW, wrap, cloud };
