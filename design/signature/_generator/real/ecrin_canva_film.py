"""L'écrin (SG22) opening film from two Canva AI photos (Dec 16 2026, Mohamed: "use Canva for the design").
closed.png and open.png (1536 x 2720, same box, marble, pearls and light) live in
/mnt/project-files/design/ecrin-canva/. The film: hold on the closed box, the camera pushes in slowly, a warm
golden light swells from the box's seam, the box opens inside the light (crossfade at the brightest moment), then
the light settles onto the two rings. 30 fps, 780 x 1688 like the other films.
Run: python3 ecrin_canva_film.py <src_dir> <out_dir>   (writes opening.mp4, cover.webp, hall.webp)
"""
import os, subprocess, sys

import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
W, H, FPS, SECONDS = 780, 1688, 30, 7.5
N = int(FPS * SECONDS)
closed = np.asarray(Image.open(f"{src}/closed.png").convert("RGB"), dtype=np.float32) / 255
opened = np.asarray(Image.open(f"{src}/open.png").convert("RGB"), dtype=np.float32) / 255
sh, sw = closed.shape[:2]
# Canva drew the closed box's base a little higher than the open one: lower it so the two line up when they cross
SHIFT = int(os.environ.get("SHIFT", 40))
closed = np.concatenate([np.repeat(closed[:1], SHIFT, axis=0), closed[:-SHIFT]], axis=0)
CX, CY = 0.5, 0.585  # the box's seam, where the light comes from (fraction of the source image)


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def view(img, zoom):
    """Crop a phone frame around the box at this zoom (1 = full height) and resize to W x H."""
    ch = sh / zoom
    cw = ch * W / H
    cy = min(max(CY * sh - (CY * sh - sh / 2) / zoom, ch / 2), sh - ch / 2)
    cx = sw / 2
    box = (int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2))
    pil = Image.fromarray((img * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS, box=box)
    return np.asarray(pil, dtype=np.float32) / 255, box


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def glow_map(box, t):
    """Warm light from the box: first a thin line along the seam as the lid lifts, then a soft flash that the box
    opens inside, then a glow resting in the open box over the rings, with a faint beam rising."""
    gx = (CX * sw - box[0]) / (box[2] - box[0]) * W
    gy = (CY * sh - box[1]) / (box[3] - box[1]) * H
    dx, dy = (xx - gx) / W, (yy - gy) / H
    seam = np.exp(-(dx ** 2 / 0.035 + (dy - 0.012) ** 2 / 0.00025)) * ease((t - 0.9) / 1.2) * (1 - ease((t - 3.0) / 0.8))
    flash = np.exp(-(dx ** 2 / 0.12 + (dy + 0.01) ** 2 / 0.03)) * ease((t - 1.8) / 1.0) * (1 - ease((t - 3.4) / 1.6))
    rest = np.exp(-(dx ** 2 / 0.03 + (dy + 0.035) ** 2 / 0.0035)) * ease((t - 3.0) / 1.0) * (1 - 0.3 * ease((t - 5.0) / 2.0))
    beam = np.exp(-(dx ** 2 / 0.012)) * np.exp(-np.clip(-dy, 0, None) / 0.25) * (dy < -0.02) * ease((t - 2.6) / 1.2) \
        * (1 - 0.6 * ease((t - 4.5) / 2.5))
    return seam * 0.9 + flash * 1.45 + rest * 0.45 + beam * 0.22


GOLD = np.array([1.0, 0.86, 0.6], dtype=np.float32)
tmp = os.path.join(out, "_frames")
os.makedirs(tmp, exist_ok=True)
for f in range(N):
    t = f / FPS
    zoom = 1.0 + 0.2 * ease((t - 0.3) / 7.0)
    a, box = view(closed, zoom)
    b, _ = view(opened, zoom)
    mix = ease((t - 2.5) / 1.1)  # the box opens inside the flash of light
    img = a * (1 - mix) + b * mix
    g = glow_map(box, t)[..., None] * GOLD
    img = 1 - (1 - img) * (1 - np.clip(g, 0, 1))  # screen: light adds without going grey
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(f"{tmp}/f{f:04d}.png")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{tmp}/f%04d.png", "-c:v", "libx264",
                "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                f"{out}/opening.mp4"], check=True)
Image.open(f"{tmp}/f0000.png").save(f"{out}/cover.webp", quality=86)
Image.open(f"{tmp}/f{N - 1:04d}.png").save(f"{out}/hall.webp", quality=86)
for p in os.listdir(tmp):
    os.remove(os.path.join(tmp, p))
os.rmdir(tmp)
