"""Post-process the Palais renders: bloom on the hall's lights, door leaves cropped to the doorway, WebP."""
import sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
hall = Image.open(f"{src}/hall.png").convert("RGB")
a = np.asarray(hall).astype(np.float32) / 255
h, w = a.shape[:2]
# soften the camera light's hot spot on the floor near the bottom
yy, xx = np.mgrid[0:h, 0:w]
spot = np.exp(-(((xx - w * 0.5) / (w * 0.09)) ** 2 + ((yy - h * 0.968) / (h * 0.03)) ** 2))
a = a * (1 - 0.22 * spot[..., None])
# the render is bright everywhere: deepen the mid-tones a little so gold and marble read
a = a ** 1.18
lum = a @ np.array([0.2126, 0.7152, 0.0722])
mask = np.clip((lum - 0.93) / 0.07, 0, 1)
mask[int(h * 0.82):] = 0  # no bloom on the floor's specular spot
bright = Image.fromarray((mask[..., None] * a * 255).astype(np.uint8))
glow = np.asarray(bright.filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255 * 0.35
glow += np.asarray(bright.filter(ImageFilter.GaussianBlur(24))).astype(np.float32) / 255 * 0.25
out = Image.fromarray((np.clip(a + glow * np.array([1.0, 0.92, 0.78]), 0, 1) * 255).astype(np.uint8))
out = ImageEnhance.Contrast(out).enhance(1.08)
out = ImageEnhance.Color(out).enhance(1.06)
out.save(f"{dst}/hall.webp", "WEBP", quality=82, method=6)
# door leaves: the doorway is 300 x 600 px at (45, 196) on the 390 x 844 phone frame
s = 2
for side, box in (("l", (45 * s, 196 * s, 195 * s, 796 * s)), ("r", (195 * s, 196 * s, 345 * s, 796 * s))):
    Image.open(f"{src}/door_{side}.png").convert("RGBA").crop(box).save(f"{dst}/door-{side}.webp", "WEBP", quality=86, method=6)
frame = Image.open(f"{src}/frame.png").convert("RGBA")
frame.save(f"{dst}/frame.webp", "WEBP", quality=86, method=6)
