"""Arabic reed pen (qalam) for A la plume (SG44), computed: a cane barrel with one node, the long scooped cut and the
slanted, slit nib stained with ink. Drawn flat, nib at the left end, light from above. Usage: python reed.py out.png"""
import sys

import cv2
import numpy as np

S = 2
W, H = 1500 * S, 110 * S
rng = np.random.default_rng(7)
x = np.arange(W)[None, :] / S
y = (np.arange(H)[:, None] - H / 2) / S
smooth = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t
rgb = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], np.float32)


def noise(sx, sy, seed):
    r = np.random.default_rng(seed).normal(size=(int(H / sy) + 4, int(W / sx) + 4)).astype(np.float32)
    n = cv2.resize(r, (W, H), interpolation=cv2.INTER_CUBIC)
    return n / n.std()


# --- outline: the barrel, a swelling at the node, the shoulders of the cut, a flat nib cut on the slant
half = 25 + 1.2 * np.sin(x / 210) + 4.2 * np.exp(-(((x - 930) / 13) ** 2)) - 2.4 * np.exp(-(((x - 950) / 9) ** 2))
body = smooth(150, 330, x)
half = lerp(8.5, half, body)
bend = 3.5 * np.sin(x / 520 + 0.4)
v = (y - bend) / half
left = 4 + (v + 1) * 5.5  # the slant of the nib
right = 1492 - 5 * v**2
aa = 0.8
alpha = np.clip((1 - np.abs(v)) * half / aa, 0, 1) * np.clip((x - left) / aa, 0, 1) * np.clip((right - x) / aa, 0, 1)

# --- the skin of the cane
n = np.sqrt(np.clip(1 - v**2, 0, 1))
lit = 0.36 + 0.62 * np.clip(-v * 0.62 + n * 0.72, 0, 1)
fibre = noise(190 * S, 1.3 * S, 1) * 0.045 + noise(60 * S, 0.8 * S, 2) * 0.03
patch = noise(130 * S, 12 * S, 3)
tone = np.clip(0.52 + 0.14 * patch + fibre, 0, 1)[..., None]
cane = lerp(rgb("#8E5A24"), rgb("#D9A75C"), tone) * (lit + 0.12)[..., None]
cane += (np.exp(-(((v + 0.42) / 0.13) ** 2)) * (52 + 14 * fibre * 8))[..., None] * np.array([1, 0.92, 0.72])
ring = np.exp(-(((x - 943) / 4.5) ** 2)) * 0.55 + np.exp(-(((x - 925) / 3) ** 2)) * 0.22
cane *= 1 - ring[..., None]

# --- the scoop: pale inside of the cane, its rim, and the shade of its shoulder
edge = 300 - 95 * np.clip(np.abs(v), 0, 1) ** 1.7
inside = 1 - smooth(edge - 2, edge + 2, x)
wall = np.clip(np.abs(v) - 0.82, 0, 1) / 0.18 * smooth(120, 260, x)
scoop = lerp(rgb("#C9A06A"), rgb("#F0D9AC"), np.clip(0.55 + v * 0.42 + fibre * 2.4, 0, 1)[..., None])
scoop *= (1 - 0.42 * np.exp(-((edge - x) / 26).clip(0) ** 1.0) * (x < edge))[..., None]
scoop = lerp(scoop, rgb("#A97436"), (wall * 0.8)[..., None])
col = lerp(cane, scoop, inside[..., None])
rim = np.exp(-(((x - edge) / 2.2) ** 2))
col = lerp(col, rgb("#F7E6BF"), (rim * 0.55)[..., None])

# --- slit and ink
slit = np.exp(-(((y - bend) / 0.75) ** 2)) * (1 - smooth(92, 104, x)) * (x > 6)
col *= 1 - 0.8 * slit[..., None]
stain = 1 - smooth(58, 86, x + 9 * noise(26 * S, 5 * S, 5) * 0.6 + 10 * np.abs(v))
wash = 1 - smooth(80, 150, x + 12 * noise(30 * S, 7 * S, 6) * 0.6)
col = lerp(col, col * np.array([0.55, 0.45, 0.42]), (wash * 0.6)[..., None])
wet = rgb("#1B1420") + (np.exp(-(((v + 0.35) / 0.2) ** 2)) * 70)[..., None]
col = lerp(col, wet, (stain * 0.96)[..., None])

img = np.dstack([np.clip(col, 0, 255)[..., ::-1], alpha * 255]).astype(np.uint8)
img = cv2.resize(img, (W // S, H // S), interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[1], img)
