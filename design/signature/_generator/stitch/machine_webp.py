"""Turns the renders of machine.py into public/signature/stitch/machine-{needle,arm,shade}.webp (needs Pillow, numpy)."""
import os
import sys

import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/st/mm"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/signature/stitch/")
for name in ("needle", "arm"):
    im = Image.open(f"{SRC}/{name}.png").convert("RGBA").resize((1200, 2200), Image.LANCZOS)
    im.save(f"{OUT}machine-{name}.webp", quality=84, alpha_quality=90, method=6)
im = Image.open(f"{SRC}/shade.png").convert("RGBA").resize((400, 560), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
h, w = a.shape[:2]
y, x = np.mgrid[0:h, 0:w]
edge = np.clip(np.minimum(x, w - 1 - x) / (w * 0.16), 0, 1) * np.clip(np.minimum(y / (h * 0.3), (h - 1 - y) / (h * 0.06)), 0, 1)
a[..., 3] *= edge * edge * (3 - 2 * edge)
a[..., :3] = (44, 28, 14)
Image.fromarray(a.astype(np.uint8)).save(f"{OUT}machine-shade.webp", quality=80, method=6)
