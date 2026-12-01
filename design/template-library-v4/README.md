# Template library v4 (light, eye-friendly)

Source of the template catalogue: 28 light templates in 4 groups, 12 marked for launch, 3 palettes each.
Made by the design thread on 30 Nov 2026 (previews in the Drive folder "Template library v4").

- `_generator/data4.js`: template data (names, scenes, fonts, palettes, ideas). `data3.js` and `data.js` are earlier versions it builds on.
- `_generator/scenes*.js`: one SVG scene function per template, `S[scene](palette)`, 390 x 844.
- `_generator/render4.js`: renders the preview boards (needs Playwright and network fonts).

The app does not read this folder at runtime. `scripts/gen-templates.mjs` turns it into
`src/lib/templates/catalogue.ts` and the animated scenes in `public/templates/<code>/palette-N.svg`.
