// Builds the template catalogue and the animated scene files from the design library v4.
// Run: node scripts/gen-templates.mjs   (then: node --experimental-strip-types scripts/gen-template-seed.mjs)
//
// Input:  design/template-library-v4/_generator (data4.js + scenes*.js, CommonJS, from the design thread)
// Output: src/lib/templates/catalogue.ts, public/templates/<code>/palette-<n>.svg (animated scene) and
//         public/templates/<code>/fx-<n>.svg (sparkles only, laid over an HQ illustration).
// HQ illustrations live in public/templates-hq/<code>/palette-<n>.webp (added by scripts/import-hq.mjs,
// never deleted here); the catalogue lists which palettes have one.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const GEN = "../design/template-library-v4/_generator/";
const DATA = require(GEN + "data4.js");
const { S, W, H } = require(GEN + "scenes4.js");

// Design groups -> catalogue themes.
const THEME = {
  "1_Wedding_evening_ivory_gold": "mariage",
  "2_Engagement_henna_daytime": "fiancailles",
  "3_Parties_birthdays": "fetes",
  "4_Conferences_corporate": "entreprise",
};

// Design event tag -> event types the editor supports today (spec: wedding, engagement, birthday).
// Conference and gala templates use the conference event type (agenda, speakers, logo, registration).
const EVENTS = {
  wedding: ["wedding", "engagement"],
  kteb: ["wedding"],
  khotba: ["engagement", "wedding"],
  henna: ["wedding", "engagement"],
  week: ["wedding"],
  birthday: ["birthday"],
  party: ["birthday"],
  baby: ["birthday"],
  conference: ["conference"],
  gala: ["conference"],
};

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// ---------------------------------------------------------------------------
// Motion: CSS inside each SVG, so the scene animates even as a plain <img>.
// Entrances animate `transform`, the endless motion animates `translate`/`scale`/`opacity`, so they never fight.
// The scene "builds itself" (elements fade and rise in, lines draw), then breathes gently:
// sparkles twinkle, glows drift. Everything is off for prefers-reduced-motion.
// ---------------------------------------------------------------------------
const MOTION = {
  // scene -> entrance style for the filled shapes
  ballons: "rise",
  confetti: "fall",
  lagune: "sway",
  djerba: "sway",
  hammamet: "sway",
  luneDoree: "rise",
  semaine: "slide",
  agora: "slide",
};

function animate(svgInner, scene) {
  let i = 0;
  let out = svgInner
    // Sample words from the design previews ("LOGO", "2026", day names) never reach a real invitation:
    // the host's own text is rendered by the page.
    .replace(/<text[\s\S]*?<\/text>/g, "")
    // Outlines draw themselves (frames, arches, lines).
    .replace(/<(path|rect|line|circle|ellipse)((?:(?!\/?>)[\s\S])*?fill="none"(?:(?!\/?>)[\s\S])*?)(\/?>)/g, (m, tag, attrs, end) => {
      if (!/stroke=/.test(attrs)) return m;
      return `<${tag} class="dr d${i++ % 6}" pathLength="1"${attrs}${end}`;
    })
    // Small dots and sparkles twinkle, big soft glows drift.
    .replace(/<circle(?! class=)([^>]*?) r="([\d.]+)"([^>]*)>/g, (m, a1, r, a2) => {
      const k = Number(r) <= 4.5 ? "tw" : /filter=/.test(a1 + a2) ? "gl" : "sh";
      return `<circle class="${k} d${i++ % 6}"${a1} r="${r}"${a2}>`;
    })
    // Other shapes enter.
    .replace(/<(path|rect|ellipse|line|polygon|text)(?! class=)(?=[\s>\/])/g, (m, tag) => `<${tag} class="sh d${i++ % 6}"`);
  // The first full-size background rectangle never moves.
  out = out.replace(/<rect class="sh d\d"( width="390" height="844")/, "<rect$1");
  return `<g class="m-${MOTION[scene] ?? "up"}">${out}</g>`;
}

const STYLE = `<style>
@media (prefers-reduced-motion: no-preference) {
  .sh,.tw,.gl{transform-box:fill-box;transform-origin:center}
  .m-up .sh{animation:up 1.4s cubic-bezier(.2,.7,.2,1) both}
  .m-rise .sh{animation:rise 2.2s cubic-bezier(.2,.7,.2,1) both, bob 6s ease-in-out 2.2s infinite alternate}
  .m-fall .sh{animation:fall 1.8s cubic-bezier(.2,.7,.2,1) both, bob 5s ease-in-out 1.8s infinite alternate}
  .m-sway .sh{animation:up 1.6s cubic-bezier(.2,.7,.2,1) both, sway 7s ease-in-out 1.6s infinite alternate}
  .m-slide .sh{animation:slide 1.2s cubic-bezier(.2,.7,.2,1) both}
  .dr{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 2.6s ease-in-out .3s forwards}
  .tw{animation:pop .8s ease-out both, tw 3.2s ease-in-out .8s infinite alternate}
  .gl{animation:glow 9s ease-in-out infinite alternate}
  .d1{animation-delay:.15s}.d2{animation-delay:.3s}.d3{animation-delay:.45s}.d4{animation-delay:.6s}.d5{animation-delay:.75s}
}
@keyframes up{from{opacity:0;transform:translateY(18px)}}
@keyframes rise{from{opacity:0;transform:translateY(260px)}}
@keyframes fall{from{opacity:0;transform:translateY(-120px) rotate(-30deg)}}
@keyframes slide{from{opacity:0;transform:translateX(-40px)}}
@keyframes bob{to{translate:0 -10px}}
@keyframes sway{to{translate:14px 0}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes pop{from{scale:.2}}
@keyframes tw{to{opacity:.25}}
@keyframes glow{to{translate:18px -14px;scale:1.12}}
</style>`;

// ---------------------------------------------------------------------------

const templates = DATA.map((t, index) => ({
  code: t.code,
  slug: slugify(t.name),
  name: t.name,
  theme: THEME[t.theme],
  launch: Boolean(t.launch),
  dark: false,
  scene: t.scene,
  event: t.event ?? "wedding",
  fonts: { latin: t.fonts[0], arabic: t.fonts[1] },
  eventTypes: EVENTS[t.event ?? "wedding"],
  idea: t.idea,
  opening: t.opening,
  fit: t.fit ?? "",
  sort: index + 1,
  hq: t.pal.map((_, i) => i).filter((i) => existsSync(new URL(`../public/templates-hq/${t.code}/palette-${i + 1}.webp`, import.meta.url))),
  palettes: t.pal.map((p) => ({
    name: p.n,
    light: p.light,
    sky: p.sky,
    mid: p.mid,
    deep: p.deep,
    accent: p.accent,
    ink: p.ink,
  })),
}));

const slugs = new Set(templates.map((t) => t.slug));
if (slugs.size !== templates.length) throw new Error("duplicate template slugs");
for (const t of templates) {
  if (!t.theme) throw new Error(`no theme for ${t.code}`);
  if (!S[t.scene]) throw new Error(`no scene ${t.scene} for ${t.code}`);
}

rmSync(new URL("../public/templates/", import.meta.url), { recursive: true, force: true });
let bytes = 0;
for (const t of templates) {
  const dir = new URL(`../public/templates/${t.code}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  t.palettes.forEach((_, i) => {
    const raw = DATA.find((d) => d.code === t.code).pal[i];
    const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${STYLE}`;
    const scene = animate(S[t.scene](raw), t.scene);
    const svg = `${open}${scene}</svg>\n`;
    // Sparkles and soft glows only (no background), to animate on top of an HQ illustration.
    const defs = (scene.match(/<defs>[\s\S]*?<\/defs>/g) ?? []).join("");
    const fx = `${open}${defs}<g>${(scene.match(/<circle class="(?:tw|gl) [^>]*?(?:\/>|>[\s\S]*?<\/circle>)/g) ?? []).join("")}</g></svg>\n`;
    bytes += svg.length;
    writeFileSync(new URL(`palette-${i + 1}.svg`, dir), svg);
    writeFileSync(new URL(`fx-${i + 1}.svg`, dir), fx);
  });
}

writeFileSync(
  new URL("../src/lib/templates/catalogue.ts", import.meta.url),
  `// Generated by scripts/gen-templates.mjs from design/template-library-v4 (light library v4, 30 Nov 2026).
// 28 light, eye-friendly templates in 4 groups; launch = one of the 12 launch templates. Do not edit by hand.
import type { TemplateDefinition } from "./types";

export const TEMPLATES: TemplateDefinition[] = ${JSON.stringify(templates, null, 2)};
`,
);
console.log(`${templates.length} templates, ${templates.filter((t) => t.launch).length} launch, ${(bytes / 1024).toFixed(0)} KiB of scenes`);
