"""Linen, needle and thread textures of Point de coeur (SG43), all computed here (no photo, no licence).

    python3 design/signature/_generator/stitch/cloth.py

linen.webp    one seamless tile of plain-woven linen, 96 x 96 threads, for the close-up
linen-s.webp  the same tile at the size the page shows it
needle.png    a gilt steel needle, point to the left, eye to the right
silk-*.webp   seamless satin-stitch texture that fills the names (gold, burgundy)
"""
import os

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = os.path.join(os.path.dirname(__file__), "../../../../public/signature/stitch/")
rng = np.random.default_rng(43)


def smooth(shape, sigma):
    n = gaussian_filter(rng.standard_normal(shape), sigma, mode="wrap")
    return (n / n.std()).astype(np.float32)


def linen(n=96, px=14):
    S = n * px
    pos = np.arange(S, dtype=np.float32)

    def threads():
        """Height, tint of one set of threads running down the picture; each thread wanders, swells and has slubs."""
        i = np.arange(n)
        wander = smooth((S, n), (px * 5, 0.4)) * 0.95
        slub = np.clip(smooth((S, n), (px * 7, 0.01)) - 1.7, 0, 1.3)
        width = px * (0.535 + 0.03 * smooth((S, n), (px * 4, 0.01)) + 0.10 * slub + 0.03 * rng.standard_normal(n))
        height = np.full((S, S), -1.0, np.float32)
        tint = np.zeros((S, S), np.float32)
        under = np.zeros((S, S), np.float32)
        twist = smooth((S, S), (5.0, 0.75)) * 0.6 + smooth((S, S), (16, 1.1)) * 0.5
        tone = 0.035 * rng.standard_normal(n)
        rows = pos[:, None]
        for k in i:
            c = (k + 0.5) * px + wander[:, k]
            cols = (np.floor(c)[:, None] + np.arange(-px, px + 1)).astype(int)
            d = (cols - c[:, None]) / width[:, k][:, None]
            prof = np.sqrt(np.clip(1 - d * d, 0, None)) * (width[:, k][:, None] / px * 1.9)
            # over one thread, under the next
            wave = np.cos(np.pi * (pos / px - 0.5) + np.pi * k)[:, None] * 0.42
            h = np.where(np.abs(d) < 1, prof + wave, -1)
            r = np.broadcast_to(np.arange(S)[:, None], cols.shape)
            cw = cols % S
            better = h > height[r, cw]
            height[r[better], cw[better]] = h[better]
            t = np.broadcast_to(tone[k] + 0.05 * slub[:, k][:, None], cols.shape)
            tint[r[better], cw[better]] = t[better]
        return height + twist * 0.035, tint + twist * 0.022

    hv, tv = threads()
    hh, th = threads()
    hh, th = np.roll(hh.T, px, axis=0), np.roll(th.T, px, axis=0)
    top = hv > hh
    h = np.where(top, hv, hh)
    tint = np.where(top, tv, th)
    h = gaussian_filter(h, 0.7, mode="wrap")
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * px * 0.30
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * px * 0.30
    light = (0.55 * gx + 0.72 * gy + 1.25) / np.sqrt(gx * gx + gy * gy + 1) / 1.25
    hollow = np.clip(gaussian_filter(h, px * 0.42, mode="wrap") - h, 0, 1)
    v = 0.84 + 0.28 * (light - 0.9) - 0.30 * hollow + tint * 0.9 + 0.004 * smooth((S, S), px * 9)
    v = np.clip(v, 0, 1)
    # shade is warmer than light: raw flax in the hollows, cream on the threads
    lo, mid, hi = (np.array(c, np.float32) / 255 for c in ((116, 92, 62), (228, 212, 184), (255, 249, 236)))
    t = np.clip((v - 0.35) / 0.55, 0, 1)[..., None]
    rgb = np.where(t < 0.6, lo + (mid - lo) * (t / 0.6), mid + (hi - mid) * ((t - 0.6) / 0.4))
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def needle(L=1500, R=26):
    """A cylinder that tapers to the point, polished: its shine is a ramp across the section."""
    H = R * 2 + 12
    q = 3
    x = (np.arange(L * q) / q)[None, :]
    y = (np.arange(H * q) / q - H / 2)[:, None]
    u = x / L
    r = R * 0.78 * np.minimum(1, (np.clip(u, 0, 1) / 0.42) ** 0.62)
    eye_c, eye_l, eye_h = 0.915, 0.05, 0.40
    r = r * (1 + 0.24 * np.exp(-(((u - eye_c) / 0.05) ** 2)))
    end = np.clip((u - 0.975) / 0.025, 0, 1)
    r = r * np.sqrt(1 - end**2 * 0.995)
    s = np.clip(y / np.maximum(r, 0.01), -1.2, 1.2)
    a = np.arcsin(np.clip(s, -1, 1))
    ramp_x = np.array([-90, -66, -48, -34, -22, -8, 10, 30, 48, 62, 76, 90])
    ramp = np.array([
        (120, 88, 44), (226, 190, 128), (255, 252, 240), (255, 240, 206), (214, 170, 98), (166, 118, 56),
        (112, 74, 32), (84, 54, 24), (128, 90, 42), (206, 164, 98), (168, 126, 70), (92, 62, 30)], float)
    deg = np.degrees(a) + 3 * np.sin(u * 9)
    rgb = np.stack([np.interp(deg, ramp_x, ramp[:, c]) for c in range(3)], -1)
    alpha = (np.abs(y) < r).astype(float) * (u > 0.0005)
    # the eye: a slot whose far wall catches the light
    e = ((u - eye_c) / (eye_l / 2)) ** 4 + (y / (R * eye_h)) ** 2
    rim = np.clip(1.9 - e, 0, 0.9)[..., None]
    rgb = rgb * (1 - 0.45 * rim * (y < 0)[..., None]) + 40 * rim * (y > 0)[..., None]
    alpha = np.where(e < 1, 0, alpha)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")
    return im.resize((L, H), Image.LANCZOS)


def silk(colours, S=288, pitch=6.0):
    """Slanted satin stitches in rows, seamless; shown at a third of its size inside the letters."""
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    # threads rise to the right; a whole number of them fits the tile both ways
    a, b = round(S / pitch * 0.42), round(S / pitch * 0.9)
    f = (a * x + b * y) / S
    k = np.floor(f).astype(int)
    d = (f - k - 0.5) * 2
    tone = rng.standard_normal(997)[(k * 7) % (a + b)] * 0.07
    body = np.sqrt(np.clip(1 - d * d * 0.96, 0, 1))
    v = 0.30 + 0.36 * body + tone - 0.12 * d + 0.025 * smooth((S, S), 14) + 0.02 * smooth((S, S), 0.8)
    stops = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in colours], float)
    rgb = np.stack([np.interp(np.clip(v, 0, 1), (0.05, 0.42, 0.74, 1), stops[:, c]) for c in range(3)], -1)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    cloth = linen()
    cloth.resize((1152, 1152), Image.LANCZOS).save(OUT + "linen.webp", quality=66, method=6)
    cloth.resize((500, 500), Image.LANCZOS).save(OUT + "linen-s.webp", quality=74, method=6)
    needle().save(OUT + "needle.webp", quality=90, method=6)
    silk(("#5C3B0C", "#92641A", "#C6952F", "#F3D68C")).save(OUT + "silk-gold.webp", quality=82, method=6)
    silk(("#3E0A18", "#7B1C32", "#A02F48", "#D98593")).save(OUT + "silk-burgundy.webp", quality=82, method=6)
    cloth.crop((0, 0, 700, 700)).save("/tmp/st/linen-crop.png")
