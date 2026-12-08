"""A transparent render (figures on a shadow catcher) -> a watercolour cut-out with a ragged, painted edge.
Free, OpenCV only (same painting steps as watercolour.py, but the shape is the figures' own silhouette).
args: src.png dst.(png|webp) [size] [seed]
"""
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
size = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
rng = np.random.default_rng(int(sys.argv[4]) if len(sys.argv) > 4 else 3)
im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
h, w = im.shape[:2]; s = size / max(h, w)
im = cv2.resize(im, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA); h, w = im.shape[:2]
al = im[..., 3].astype(np.float32) / 255
paper = np.array([240, 246, 249], np.float32)  # BGR of warm paper
# the figure over paper; the cast shadow only darkens the paper
rgb = im[..., :3].astype(np.float32)
straight = np.where(al[..., None] > 0.01, rgb / np.maximum(al[..., None], 1e-3), paper)
fig = (al > 0.5).astype(np.float32)
# a soft painted shadow under the feet (no shadow catcher in the render)
ys, xs = np.nonzero(fig)
foot = ys.max()
shadow = np.zeros((h, w), np.float32)
cv2.ellipse(shadow, (int(xs.mean()), int(foot - 0.004 * h)), (int(0.42 * (xs.max() - xs.min())), int(0.018 * h)), 0, 0, 360, 1.0, -1)
shadow = cv2.GaussianBlur(shadow, (0, 0), 0.012 * h)
fig = cv2.morphologyEx(fig, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
fig_soft = cv2.GaussianBlur(fig, (0, 0), 1.2)
img = straight * fig_soft[..., None] + paper * (1 - fig_soft[..., None])
img = np.clip(img, 0, 255).astype(np.uint8)
def noise(sig):
    n = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), sig)
    return (n - n.mean()) / (n.std() + 1e-6)
# washes
sm = cv2.resize(img, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
sm = cv2.pyrMeanShiftFiltering(sm, 6, 18)
sm = cv2.bilateralFilter(sm, 9, 35, 9)
a = cv2.resize(sm, (w, h), interpolation=cv2.INTER_CUBIC)
a = cv2.edgePreservingFilter(a, flags=1, sigma_s=20, sigma_r=0.3).astype(np.float32) / 255
hsv = cv2.cvtColor((a * 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.15, 0, 255)
hsv[..., 2] = 255 - (255 - hsv[..., 2]) * 0.8
a = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32) / 255
dark = 1 - a.mean(2, keepdims=True)
a = 1 - (1 - a) * (1 + 0.07 * noise(26)[..., None] + 0.01 * noise(5)[..., None])
a = a - 0.012 * noise(0.8)[..., None] * dark
# pigment pooling at wash edges and a light pencil line
g = cv2.cvtColor((np.clip(a, 0, 1) * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
e1 = cv2.GaussianBlur(cv2.Canny(g, 20, 60).astype(np.float32) / 255, (0, 0), 1.4)
a = a * (1 - 0.2 * e1[..., None])
pencil = cv2.GaussianBlur(cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (0, 0), 1.0), 18, 60).astype(np.float32) / 255, (0, 0), 0.6)
a = a * (1 - 0.42 * pencil[..., None] * np.array([0.95, 1.0, 1.05]))
# hand wobble, applied to colour and shape alike
dx = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 9) * 16
dy = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 9) * 16
mx, my = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
a = cv2.remap(np.clip(a, 0, 1), mx + dx, my + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
fig_w = cv2.remap(fig_soft, mx + dx, my + dy, cv2.INTER_LINEAR)
sh_w = cv2.remap(shadow, mx + dx, my + dy, cv2.INTER_LINEAR)
# ragged painted edge: the wash spills a little past the silhouette and breaks up at the rim
d = cv2.distanceTransform((fig_w < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
spill = np.clip(1 - d / (3 + 3 * (noise(6) * 0.5 + 0.5)), 0, 1)
edge = cv2.GaussianBlur(np.maximum(fig_w, spill * 0.85), (0, 0), 0.8)
edge = np.clip(edge * (1 - 0.18 * np.clip(noise(2.5), 0, None) * (edge < 0.98)), 0, 1)
# cast shadow as a pale grey-blue wash
shw = cv2.GaussianBlur(sh_w, (0, 0), 6) * 0.55 * (0.8 + 0.2 * noise(20))
sh_col = np.array([0.72, 0.66, 0.6], np.float32)  # BGR, cool grey wash
alpha = np.clip(edge + shw * (1 - edge), 0, 1)
col = (a * edge[..., None] + sh_col * (shw * (1 - edge))[..., None]) / np.maximum(alpha[..., None], 1e-4)
out = np.dstack([(np.clip(col, 0, 1) * 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
if dst.endswith(".webp"):
    cv2.imwrite(dst, out, [cv2.IMWRITE_WEBP_QUALITY, 88])
else:
    cv2.imwrite(dst, out)
