# HQ illustrations (launch templates)

Painterly-but-crisp backgrounds for the 12 launch templates, drawn by code (no AI image service, no paid tool).

- `_generator/scenes-*.js`: one function per template (W1 Champagne, W2 Arche ivoire, W3 Lune dorée, W4 Sidi Bou Saïd doré, J1 Lagune, J2 Olivier, J7 Semaine de fête, P1 Confetti, P2 Ballons, C1 Agora, C2 Summit, C3 Corporate). Each takes a catalogue palette and returns an SVG (1170 x 2532).
- The middle of the image (25% to 85% of the height) stays calm: the frosted door and the text card sit there.
- Render and import:

```sh
# palettes are read from design/template-library-v4 (pal.json is built by the render script)
cd design/hq-illustrations/_generator
node render.js /tmp/hq 3            # all templates, palettes 1-3, full size PNG (needs Playwright + Chromium)
cd ../../..
node scripts/import-hq.mjs /tmp/hq   # PNG -> public/templates-hq/<CODE>/palette-<n>.webp
node scripts/gen-templates.mjs       # lists them in the catalogue
```
