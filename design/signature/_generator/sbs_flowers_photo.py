"""Real photographed flowers for the Sidi Bou door (Dec 12 2026, Mohamed: "bring something from internet and use it").

Free-licence photographs from Wikimedia Commons (credits in public/signature/CREDITS.md) are cut out with rembg
(isnet-general-use), split into single blooms or small clusters, and pasted densely on the spots recorded by
sbs_flowers3d.py (PETALS=0 render: modelled leaves and stems only), over that greenery, with a soft cast shadow.

Run: python3 sbs_flowers_photo.py <cutouts dir> <render dir with front.png + spots.json> <out front.png>
"""
import json
import math
import random
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

cut_dir, render_dir, out_path = sys.argv[1:4]
S = 2  # renders are at 2x the phone frame
rng = random.Random(7)


def load(name):
    return Image.open(f"{cut_dir}/{name}.png").convert("RGBA")


def clean(im, thr=60):
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] < thr, 0, a[..., 3])
    return Image.fromarray(a)


def components(im, min_px=400):
    """Split a cut-out into its separate pieces (single blooms)."""
    a = np.array(im)
    lab, n = ndimage.label(a[..., 3] > 80)
    out = []
    for sl in ndimage.find_objects(lab):
        if sl is None:
            continue
        piece = im.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
        if piece.size[0] * piece.size[1] >= min_px:
            out.append(piece)
    return out


def hue_shift(im, deg, sat=1.0, val=1.0):
    rgb = im.convert("RGB").convert("HSV")
    h, s, v = [np.array(c, dtype=np.float32) for c in rgb.split()]
    h = (h + deg / 360 * 255) % 255
    s = np.clip(s * sat, 0, 255)
    v = np.clip(v * val, 0, 255)
    o = Image.merge("HSV", [Image.fromarray(c.astype(np.uint8)) for c in (h, s, v)]).convert("RGB")
    o.putalpha(im.split()[3])
    return o


def warm(im, val):
    """The jasmine photo is shot in blue shade: a warm, sunlit white, shaded by the flower's own relief."""
    a = np.array(im).astype(np.float32)
    lum = a[..., :3].mean(axis=2, keepdims=True)
    tint = np.array([255, 250, 240], dtype=np.float32)
    rgb = np.clip(tint * (lum / 255) ** 0.8 * val, 0, 255)
    a[..., :3] = rgb
    return Image.fromarray(a.astype(np.uint8))


# ---- sprites
bou = []
a00 = clean(load("a00"))
for d in (-22, -14, -6):  # coral-pink photo shifted toward the magenta of Sidi Bou
    bou.append(("cluster", hue_shift(a00, d, 1.1)))
for p in components(clean(load("a18"))):
    bou.append(("bloom", p))
    bou.append(("bloom", hue_shift(p, 8, 1.0, 1.08)))
a04 = clean(load("a04"))
def saturated(im, low=0.3):
    hsv = np.array(im.convert("RGB").convert("HSV"), dtype=np.float32)
    a = np.array(im)[..., 3] > 128
    return a.any() and (hsv[..., 1][a] / 255).mean() > low


for p in components(a04, 2000):
    if p.size[0] < 500 and saturated(p):
        bou.append(("bloom", p))
bou = [b for b in bou if saturated(b[1])]
jas = [p for p in components(clean(load("b046"))) if 0.6 < p.size[0] / p.size[1] < 1.6]
b025 = clean(load("b025"))
jas += [p for p in components(b025, 4000) if p.size[0] > 150][:1]
print("sprites: bougainvillea", len(bou), "jasmine", len(jas))

base = Image.open(f"{render_dir}/front.png").convert("RGBA")
W, H = base.size
flowers = Image.new("RGBA", (W, H), (0, 0, 0, 0))
spots = json.load(open(f"{render_dir}/spots.json"))
spots.sort(key=lambda s: s[3])  # far first


def paste(sprite, x, y, width, rot):
    sp = sprite.copy()
    k = width / sp.size[0]
    sp = sp.resize((max(2, int(sp.size[0] * k)), max(2, int(sp.size[1] * k))), Image.LANCZOS)
    sp = sp.rotate(rot, resample=Image.BICUBIC, expand=True)
    if rng.random() < 0.5:
        sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    flowers.alpha_composite(sp, (int(x - sp.size[0] / 2), int(y - sp.size[1] / 2)))


for kind, X, Y, z in spots:
    x, y = X * S, Y * S
    if kind == "b":
        if rng.random() < 0.55:
            continue  # one photographed bloom stands for a couple of modelled ones
        t, sp = rng.choice(bou)
        w = rng.uniform(54, 80) if t == "cluster" else rng.uniform(22, 34)
        paste(hue_shift(sp, rng.uniform(-6, 6), 1.0, rng.uniform(0.88, 1.06)), x, y, w, rng.uniform(-40, 40))
    elif kind == "j":
        if rng.random() < 0.45:
            continue
        sp = rng.choice(jas)
        sp = warm(sp, rng.uniform(0.9, 1.0))
        paste(sp, x, y, rng.uniform(20, 30), rng.uniform(0, 360))

# soft shadow of the flowers on what lies under them
alpha = flowers.split()[3]
sh = Image.new("RGBA", (W, H), (35, 40, 50, 0))
sa = alpha.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.35))
sh.putalpha(ImageChops_offset := sa.transform(sa.size, Image.AFFINE, (1, 0, -5, 0, 1, -8)))
outimg = base.copy()
outimg.alpha_composite(sh)
outimg.alpha_composite(flowers)
outimg.save(out_path)
print("saved", out_path)
