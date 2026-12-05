# Blender renders (free)

Blender runs as a Python module (`pip install -r scripts/blender/requirements.txt`, Python 3.13).

- `backgrounds.py CODE PALETTE OUT.png [W H SAMPLES]`: the HQ template background (1170 x 2532).
  Import a folder of `CODE_PALETTE.png` with `node --experimental-strip-types scripts/import-hq.mjs <folder>`.
- `entrance.py CODE PALETTE OUTDIR [SAMPLES] [preview]`: the baked 3D entrance `CODE-PALETTE.glb` and its
  cover `CODE-PALETTE.webp`, for `public/models/entrance/`. `preview` renders a quick still only.
- `lib.py`: shared helpers (palette from the catalogue, materials, sky, lights, camera).

Full batches run on GitHub: edit `render-request.json` (codes, palettes, what to render) on a `claude/*`
branch and push. The "Render HQ (Blender)" workflow renders each template in parallel and commits the
results to the branch.
