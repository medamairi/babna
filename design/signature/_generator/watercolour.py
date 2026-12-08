"""Photo -> watercolour illustration cut-out (free, OpenCV only).
args: src dst [crop x0,y0,x1,y1 fractions] [shape: blob|strip|arch] [sky 0/1] [size]
"""
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
crop = [float(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 else [0, 0, 1, 1]
shape = sys.argv[4] if len(sys.argv) > 4 else "blob"
sky = len(sys.argv) > 5 and sys.argv[5] == "1"
size = int(sys.argv[6]) if len(sys.argv) > 6 else 1000
seed = int(sys.argv[7]) if len(sys.argv) > 7 else 5
rng = np.random.default_rng(seed)
img = cv2.imread(src); H, W = img.shape[:2]
img = img[int(crop[1]*H):int(crop[3]*H), int(crop[0]*W):int(crop[2]*W)]
h, w = img.shape[:2]; s = size / max(h, w)
img = cv2.resize(img, (int(w*s), int(h*s)), interpolation=cv2.INTER_AREA); h, w = img.shape[:2]
# whitewash stays white: balance on the brightest low-saturation pixels
_f = img.astype(np.float32); _l = _f.mean(2); _sat = _f.max(2) - _f.min(2)
_m = (_l > np.percentile(_l, 80)) & (_sat < np.percentile(_sat, 50))
if _m.sum() > 500:
    ref = _f[_m].mean(0); img = np.clip(_f * (ref.mean() / ref) ** 0.85, 0, 255).astype(np.uint8)
def blur_noise(sig, amp=1.0):
    n = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), sig)
    n = (n - n.mean()) / (n.std() + 1e-6); return n * amp
# --- simplify into washes: work at half res, then upscale (soft, painterly blobs)
sm = cv2.resize(img, (w//2, h//2), interpolation=cv2.INTER_AREA)
sm = cv2.pyrMeanShiftFiltering(sm, 7, 22)
sm = cv2.bilateralFilter(sm, 9, 40, 9)
a = cv2.resize(sm, (w, h), interpolation=cv2.INTER_CUBIC)
a = cv2.edgePreservingFilter(a, flags=1, sigma_s=25, sigma_r=0.3).astype(np.float32) / 255
# --- palette: transparent, airy pigments
hsv = cv2.cvtColor((a*255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.05, 0, 255)
hsv[..., 2] = 255 - (255 - hsv[..., 2]) * 0.72
a = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32) / 255
# --- wash variation inside regions (blooms) and granulation in the darks
dark = 1 - a.mean(2, keepdims=True)
a = 1 - (1 - a) * (1 + 0.07 * blur_noise(22)[..., None] + 0.03 * blur_noise(3)[..., None])
a = a - 0.02 * blur_noise(0.8)[..., None] * dark
# --- pigment pooling at the edges of washes + a faint pencil line
g = cv2.cvtColor((np.clip(a, 0, 1)*255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
e1 = cv2.GaussianBlur(cv2.Canny(g, 25, 70).astype(np.float32) / 255, (0, 0), 1.6)
a = a * (1 - 0.18 * e1[..., None])
src_g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
pencil = cv2.GaussianBlur(cv2.Canny(cv2.GaussianBlur(src_g, (0, 0), 1.4), 40, 110).astype(np.float32) / 255, (0, 0), 0.6)
a = a * (1 - 0.22 * pencil[..., None] * np.array([0.9, 1.0, 1.05]))
# --- hand wobble
dx = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 10) * 22
dy = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 10) * 22
mx, my = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
a = cv2.remap(np.clip(a, 0, 1), mx + dx, my + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
# --- alpha
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = (xx - w/2) / (w/2); v = (yy - h/2) / (h/2)
if shape == "strip":
    d = np.abs(u) ** 4 * 0.55 + np.abs(v) ** 2.2 * 0.95
elif shape == "arch":
    top = np.where(v < -0.2, np.sqrt(u**2 + ((v + 0.2) / 0.8) ** 2), np.abs(u))
    d = np.maximum(top, (v > 0.75) * (v - 0.75) * 4 + 0)
elif shape == "corner":  # bleeds off the top-left: fades only towards bottom-right
    d = np.sqrt(np.clip(u, 0, None)**2 + np.clip(v, 0, None)**2)
elif shape == "cornerR":
    d = np.sqrt(np.clip(-u, 0, None)**2 + np.clip(v, 0, None)**2)
else:
    d = np.sqrt(u**2 * 1.0 + v**2)
d = d + 0.035 * blur_noise(4) + 0.07 * blur_noise(28)
alpha = np.clip((0.9 - d) / 0.08, 0, 1)
fade = np.clip((0.9 - d) / 0.4, 0, 1)[..., None]
a = 1 - (1 - a) * (0.35 + 0.65 * fade)
if sky:  # the sky becomes paper: blue/bright, smooth, connected to the top
    hs = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
    var = cv2.GaussianBlur((src_g.astype(np.float32) - cv2.GaussianBlur(src_g.astype(np.float32), (0, 0), 3)) ** 2, (0, 0), 4)
    cand = (((hs[..., 0] > 90) & (hs[..., 0] < 130) & (hs[..., 2] > 150)) | (hs[..., 2] > 235) & (hs[..., 1] < 40)) & (var < 25)
    cand = cv2.morphologyEx(cand.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab = cv2.connectedComponents(cand)
    topl = set(np.unique(lab[:3, :])) - {0}
    skym = np.isin(lab, list(topl)).astype(np.float32)
    skym = cv2.GaussianBlur(cv2.dilate(skym, np.ones((5, 5), np.uint8)), (0, 0), 3)
    alpha = alpha * (1 - skym * (1 - 0.0))
out = np.dstack([(np.clip(a, 0, 1) * 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
cv2.imwrite(dst, out)
