# Cadre de musee: gilt frame on a wall (Canva AI photo), window cut out, wall extended to phone aspect.
import numpy as np
from PIL import Image, ImageFilter
src = np.asarray(Image.open('/tmp/canva/frame.png').convert('RGB')).astype(np.float32)
H, W = src.shape[:2]
TOP, BOT = 430, 422          # -> 1536 x 2900
rng = np.random.default_rng(3)
def extend(rows, n, flip):
    mean = rows.mean(0)                     # (W,3) column profile
    grain = rows - rows.mean(0, keepdims=True)
    out = np.empty((n, W, 3), np.float32)
    for i in range(n):
        out[i] = mean + grain[rng.integers(len(rows))][np.roll(np.arange(W), rng.integers(W))]
    # gentle vertical gradient continuing the wall's light falloff
    g = np.linspace(0, 1, n)[:, None, None]
    out *= (1 - 0.04 * g) if not flip else (1 - 0.04 * g)
    return out[::-1] if flip else out
top = extend(src[:60], TOP, True)
bot = extend(src[1860:1940], BOT + (H-1940), False)
full = np.concatenate([top, src[:1940], bot], 0)
full = Image.fromarray(np.clip(full, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
fa = np.asarray(full).astype(np.float32)
fa[TOP:TOP+1940] = src[:1940]       # keep the original sharp
# window alpha
x0, x1, y0, y1 = 347, 1182, 424 + TOP, 1571 + TOP
lum = fa.mean(2)
alpha = np.full(lum.shape, 255, np.float32)
win = np.zeros_like(alpha, bool); win[y0-8:y1+8, x0-8:x1+8] = True
alpha[win] = np.clip((246 - lum[win]) / 22 * 255, 0, 255)
alpha[y0+10:y1-10, x0+10:x1-10] = 0
rgba = np.dstack([fa, alpha]).clip(0, 255).astype(np.uint8)
im = Image.fromarray(rgba, 'RGBA')
im.save('/tmp/musee_frame.png')
print('size', im.size, 'window', x0, y0, x1, y1)
