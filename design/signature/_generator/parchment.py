"""Hikayetna page paper (Dec 12 2026, Mohamed's reference: an old stained parchment with burnt, torn edges and an
illuminated border). Everything is generated here (numpy noise, no photograph, no stock image):

    parchment.webp   a seamless 640 px tile: tan vellum, large water stains, foxing, fine cracks and fibres
    edge-l/-r.webp   vertical strips (repeat-y): burnt, torn rim; edge-t/-b.webp the same for the head and the foot
    mask-l/-r/-t/-b.png   the same strips as alpha masks (the paper is cut away outside the tear)

Run: python3 parchment.py <out_dir>
"""
import sys
import numpy as np
from PIL import Image

out = sys.argv[1]
rng = np.random.default_rng(7)


def fnoise(h, w, beta, seed):
    """Periodic fractal noise: white noise shaped in the frequency domain by 1/f^beta (tiles seamlessly)."""
    r = np.random.default_rng(seed)
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    spec = (r.normal(size=(h, w)) + 1j * r.normal(size=(h, w))) / f ** beta
    spec[0, 0] = 0
    n = np.real(np.fft.ifft2(spec))
    n -= n.min()
    return n / n.max()


def lerp(a, b, t):
    return a + (b - a) * t[..., None]


S = 1024
base = fnoise(S, S, 1.6, 1)                     # broad tone
stain = fnoise(S, S, 2.2, 2)                    # big water stains
mid = fnoise(S, S, 1.1, 3)                      # mottling
fine = fnoise(S, S, 0.5, 4)                     # grain
ridge = 1 - np.abs(fnoise(S, S, 1.4, 5) * 2 - 1)  # thin ridges = cracks
light = np.array([236, 219, 178], float)
dark = np.array([176, 138, 84], float)
t = 0.22 + 0.42 * base + 0.18 * (mid - 0.5)
img = lerp(light, dark, np.clip(t, 0, 1))
# stains: darker rims where water dried
st = np.clip((stain - 0.62) * 6, 0, 1)
rim = np.clip(1 - np.abs(stain - 0.64) * 30, 0, 1)
stain_col = np.array([150, 104, 52], float)
img = lerp(img, stain_col, 0.16 * st + 0.22 * rim)
# foxing: small brown spots
fox = np.zeros((S, S))
for _ in range(140):
    y, x = rng.integers(0, S, 2)
    r = rng.uniform(1.5, 7)
    yy, xx = np.ogrid[:S, :S]
    d = np.sqrt(((yy - y + S / 2) % S - S / 2) ** 2 + ((xx - x + S / 2) % S - S / 2) ** 2)
    fox = np.maximum(fox, np.clip(1 - d / r, 0, 1) * rng.uniform(0.2, 0.7))
img = img * (1 - 0.28 * fox[..., None]) + np.array([-6, -10, -14]) * fox[..., None]
# cracks and fibres
cr = np.clip((ridge - 0.985) * 40, 0, 1)
img = img * (1 - 0.10 * cr[..., None])
img = img * (0.94 + 0.12 * fine[..., None])
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f"{out}/parchment.webp", quality=82, method=6)


def edge(length, depth, seed):
    """A torn burnt rim along one side, as (rgba strip, alpha mask), 'depth' px deep, the outside at column 0."""
    r1 = fnoise(1, length, 1.3, seed)[0]
    r2 = fnoise(1, length, 1.0, seed + 1)[0]
    jag = np.convolve(np.random.default_rng(seed).normal(size=length), np.ones(3) / 3, mode="same")
    smooth = depth * (0.12 + 0.46 * r1)               # the line of the burn
    tear = smooth + depth * 0.07 * (r2 - 0.5) + 0.9 * jag  # the torn rim itself, more ragged
    x = np.arange(depth)[None, :]
    d = x - tear[:, None]                              # distance into the paper
    ds = x - smooth[:, None]
    alpha = np.clip(d * 0.9 + 0.5, 0, 1)
    burn = np.clip(1 - (ds + 3) / (depth * 0.6), 0, 1) ** 1.4  # charred near the tear, fading inwards
    burn = np.maximum(burn, np.clip(1 - d / 3.0, 0, 1) * 0.95)  # a thin black char line on the torn rim
    tex = fnoise(length, length, 1.2, seed + 2)[:, :depth]
    col = lerp(np.array([150, 108, 58], float), np.array([58, 32, 14], float), np.clip(burn * (0.8 + 0.4 * tex), 0, 1))
    a_burn = np.clip(burn * 1.15, 0, 1) * alpha
    rgba = np.dstack([col, a_burn * 255]).astype(np.uint8)
    mask = np.dstack([np.zeros((length, depth, 3)), alpha * 255]).astype(np.uint8)
    return rgba, mask


L, D = 1024, 90
for side, seed in (("l", 11), ("r", 21), ("t", 31), ("b", 41)):
    rgba, mask = edge(L, D, seed)
    if side == "r":
        rgba, mask = rgba[:, ::-1], mask[:, ::-1]
    if side in ("t", "b"):
        rgba, mask = rgba.transpose(1, 0, 2), mask.transpose(1, 0, 2)
        if side == "b":
            rgba, mask = rgba[::-1], mask[::-1]
    Image.fromarray(rgba, "RGBA").save(f"{out}/edge-{side}.webp", quality=88, method=6)
    Image.fromarray(mask, "RGBA").save(f"{out}/mask-{side}.png", optimize=True)
