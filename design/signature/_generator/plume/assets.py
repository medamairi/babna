"""Puts the pictures of A la plume (SG44) together.
Usage: python assets.py src_folder out_folder   (src: well-paper/-shadow/-mask.png, reed.png, quill.png)"""
import os
import sys

import cv2
import numpy as np

src, out = sys.argv[1:3]
q = [cv2.IMWRITE_WEBP_QUALITY, 88]

# --- inkwell: the crystal photographed on paper, cut on its outline, over its own shadow
paper = cv2.imread(f"{src}/well-paper.png")[..., :3].astype(np.float32)
mask = cv2.imread(f"{src}/well-mask.png", -1)[..., 3].astype(np.float32) / 255
shade = cv2.imread(f"{src}/well-shadow.png", -1)[..., 3].astype(np.float32) / 255
n = paper.shape[0]
yy, xx = np.mgrid[0:n, 0:n] / (n / 2) - 1
fade = np.clip((1 - np.hypot(xx, yy)) / 0.25, 0, 1)
shade = shade * fade * 0.8
warm = np.array([14, 32, 52], np.float32)
a = mask + shade * (1 - mask)
col = (paper * mask[..., None] + warm * (shade * (1 - mask))[..., None]) / np.maximum(a, 1e-4)[..., None]
cv2.imwrite(f"{out}/inkwell.webp", np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8), q)

reed = cv2.imread(f"{src}/reed.png", -1)
cv2.imwrite(f"{out}/reed.webp", reed[:, : 1500], q)

if os.path.exists(f"{src}/quill.png"):
    cv2.imwrite(f"{out}/quill.webp", cv2.imread(f"{src}/quill.png", -1), q)

# --- paper: a seamless tile of ivory cotton, soft clouds and a fine tooth (the noise is made in the frequency domain)
N = 512
rng = np.random.default_rng(3)
fx, fy = np.meshgrid(np.fft.fftfreq(N), np.fft.rfftfreq(N), indexing="ij")
rad = np.hypot(fx, fy)


def grain(low, high, power, seed):
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.normal(size=(N, N)))
    band = np.where((rad >= low) & (rad <= high), 1 / np.maximum(rad, 1e-3) ** power, 0)
    g = np.fft.irfft2(f * band, s=(N, N))
    return g / g.std()


relief = grain(0.03, 0.42, 0.75, 5)
light = np.roll(relief, (1, 1), (0, 1)) - np.roll(relief, (-1, -1), (0, 1))
tone = 1 + 0.0085 * light + 0.0035 * grain(0.004, 0.03, 1.2, 6)
sheet = np.array([221, 239, 249], np.float32) * tone[..., None]
for _ in range(90):  # a few cotton fibres
    x, y = rng.integers(0, N, 2)
    a = rng.uniform(0, 2 * np.pi)
    pts = [(x, y)]
    for _ in range(rng.integers(6, 16)):
        a += rng.normal() * 0.35
        pts.append((pts[-1][0] + 3 * np.cos(a), pts[-1][1] + 3 * np.sin(a)))
    m = np.zeros((N, N), np.uint8)
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            cv2.polylines(m, [np.round((np.array(pts) + (ox, oy)) * 16).astype(np.int32)], False, 255, 1, cv2.LINE_AA, 4)
    sheet *= 1 - (m.astype(np.float32) / 255 * rng.uniform(0.015, 0.05))[..., None]
cv2.imwrite(f"{out}/paper.webp", np.clip(sheet, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
