# Côte italienne (SG28), Porcelaine bleue (SG29), Bohème (SG30), Jardin sous verre (SG31):
# Canva AI flat-lay photos (blank deckled card), exported from Canva at 1530 x 2720 to /tmp/canva/<name>.png.
# -> public/signature/real/<name>/{scene,bg}.webp and flora cutouts (rembg birefnet-general).
# Run with the rembg venv from the repo root: /tmp/rbenv/bin/python design/signature/_generator/real/flatlay_assets.py
from PIL import Image, ImageFilter
import numpy as np
import sys
from rembg import remove, new_session
# Optional args: only these flora keys (BiRefNet is memory hungry: one key per run is safest).
ONLY = set(sys.argv[1:])

S = new_session('birefnet-general')
CUTS = {
    'cote': {'ci-bougain': (0, 120, 620, 1350), 'ci-lemons': (880, 250, 1530, 1000)},
    'porcelaine': {'po-delph': (0, 1380, 620, 2720), 'po-pea': (880, 180, 1530, 1020), 'po-plate': (950, 1900, 1530, 2500)},
    'boheme': {'bo-dried': (0, 0, 1100, 950), 'bo-dried2': (900, 1550, 1530, 2720)},
    'jardin': {'ja-hydra': (0, 1500, 820, 2720)},
}
for name, cuts in CUTS.items():
    im = Image.open(f'/tmp/canva/{name}.png').convert('RGB')
    if not ONLY:
      im.resize((1152, 2040), Image.LANCZOS).save(f'public/signature/real/{name}/scene.webp', quality=84, method=6)
      im.resize((576, 1020), Image.LANCZOS).filter(ImageFilter.GaussianBlur(6)).save(
        f'public/signature/real/{name}/bg.webp', quality=74, method=6)
    for key, box in cuts.items():
        if ONLY and key not in ONLY:
            continue
        out = remove(im.crop(box), session=S)
        out = out.crop(out.getbbox()); out.thumbnail((700, 700))
        out.save(f'public/signature/flora/{key}.webp', quality=86)
        print(name, key, out.size)
