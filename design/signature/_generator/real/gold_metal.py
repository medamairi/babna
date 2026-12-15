# Metallic gold paper tile for Fil d'or (Dec 15 2026, Mohamed: "make it look more metallic").
# Brushed-foil look: horizontal streaks, fine sparkle, deeper lows and near-white highlights. Tileable 760 x 380.
# Run from the repo root: python3 design/signature/_generator/real/gold_metal.py
import numpy as np
from PIL import Image

W, H = 760, 380
rng = np.random.default_rng(7)


def tile(shape_y, shape_x):
    """Periodic smooth noise: random spectrum, inverse FFT (tiles seamlessly)."""
    fy = np.fft.fftfreq(H)[:, None]
    fx = np.fft.fftfreq(W)[None, :]
    amp = 1.0 / (1e-3 + np.sqrt((fy * shape_y) ** 2 + (fx * shape_x) ** 2))
    spec = amp * np.exp(2j * np.pi * rng.random((H, W)))
    n = np.real(np.fft.ifft2(spec))
    return (n - n.mean()) / n.std()


brushed = tile(1.0, 40.0)  # fine horizontal brushing
cloud = tile(1.0, 1.0)  # soft large tone changes
grain = rng.standard_normal((H, W))
t = 0.16 * brushed + 0.07 * cloud + 0.04 * grain
t = np.tanh(t)

lo = np.array([196, 160, 88], float)
mid = np.array([226, 198, 132], float)
hi = np.array([248, 232, 186], float)
img = np.where(t[..., None] > 0, mid + t[..., None] * (hi - mid), mid + (-t[..., None]) * (lo - mid))
spark = rng.random((H, W)) < 0.002
img[spark] = img[spark] * 0.3 + np.array([255, 250, 232]) * 0.7
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save('public/signature/real/paper/gold-metal.webp', quality=90)
print('ok')
