"""Canva AI door photo + view photo -> portal folder (facade, door-l, door-r, view, front) for the Babna portal gate.
Usage: canva_portal.py door.png view.png out_dir mode(teal|wood) x0 y0 x1 y1 seam
(x0..x1, y0 = top of the arch, y1 = threshold, seam = x of the meeting stiles, all in door.png pixels).
Prints the doorBox (percent of the 390 x 844 stage)."""
import sys, numpy as np, cv2
from scipy.ndimage import median_filter, gaussian_filter1d
door, view, out, mode = sys.argv[1:5]
x0, y0, x1, y1, seam = map(int, sys.argv[5:10])
im = cv2.imread(door); H0, W0 = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
pad = 30
roi = np.zeros(im.shape[:2], np.uint8); roi[y0 - pad:y1 + 4, x0 - pad:x1 + pad] = 1
if mode == "rect":  # a straight-topped door on a wall of the same colour: the given box is the doorway
    m = np.zeros(im.shape[:2], bool); m[y0:y1, x0:x1] = True
elif mode == "sage":
    m = (hsv[..., 0] > 30) & (hsv[..., 0] < 95) & (hsv[..., 1] > 18) & (hsv[..., 2] < 200)
elif mode == "teal":
    m = (hsv[..., 0] > 70) & (hsv[..., 0] < 105) & (hsv[..., 1] > 40)
else:  # dark wood against a lighter ochre wall
    m = (hsv[..., 2] < 0.62 * np.median(hsv[..., 2][roi > 0]))
paint = (m & (roi > 0))
m = paint.astype(np.uint8) * 255
k = 15
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k * 2 + 1, k * 2 + 1)))
n, lab, st, _ = cv2.connectedComponentsWithStats(m); big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = (lab == big).astype(np.uint8) * 255
ys = np.where(m.any(1))[0]
hw = np.zeros(H0)
for y in ys:
    xs = np.where(m[y])[0]; hw[y] = max(seam - xs[0], xs[-1] + 1 - seam)
hw = gaussian_filter1d(median_filter(hw, size=31), 3)
top, bot = ys[0], min(ys[-1], y1)
m[:] = 0
for y in range(top, bot + 1):
    if hw[y] > 2: m[y, int(round(seam - hw[y])):int(round(seam + hw[y]))] = 255
m = cv2.GaussianBlur(m, (0, 0), 1.2)
# stage crop: 780 x 1688, centred on the seam, full height
S = 1688 / H0; cw = int(round(780 / S)); cx0 = int(round(seam - cw / 2))
crop = lambda a: cv2.resize(a[:, cx0:cx0 + cw], (780, 1688), interpolation=cv2.INTER_AREA)
imc, mc = crop(im), crop(m)
rgba = lambda c, a: np.dstack([c, a])
cv2.imwrite(f"{out}/facade.webp", rgba(imc, 255 - mc), [cv2.IMWRITE_WEBP_QUALITY, 88])
sx = int(round((seam - cx0) * S))
ml, mr = mc.copy(), mc.copy(); ml[:, sx:] = 0; mr[:, :sx] = 0
cv2.imwrite(f"{out}/door-l.webp", rgba(imc, ml), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(f"{out}/door-r.webp", rgba(imc, mr), [cv2.IMWRITE_WEBP_QUALITY, 88])
# things standing in front of the doorway (pots, plants) stay on the facade: pixels of the doorway's lower half
# that are not door paint go to front.webp, drawn over the swinging leaves
front = np.zeros(im.shape[:2], np.uint8)
if mode not in ("rect",):
    lower = np.zeros_like(front, bool); lower[(top + bot) // 2:bot + 1] = True
    obj = (m > 127) & lower & ~cv2.dilate(paint.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    obj = cv2.morphologyEx(obj.astype(np.uint8) * 255, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(obj)
    for i in range(1, n2):
        if st2[i, cv2.CC_STAT_AREA] > 4000: front[lab2 == i] = 255
    front = cv2.GaussianBlur(front, (0, 0), 1.2)
cv2.imwrite(f"{out}/front.webp", rgba(imc, crop(front)), [cv2.IMWRITE_WEBP_QUALITY, 86])
v = cv2.imread(view); vs = max(780 / v.shape[1], 1688 / v.shape[0]); v = cv2.resize(v, None, fx=vs, fy=vs, interpolation=cv2.INTER_AREA)
oy, ox = (v.shape[0] - 1688) // 2, (v.shape[1] - 780) // 2
cv2.imwrite(f"{out}/view.webp", v[oy:oy + 1688, ox:ox + 780], [cv2.IMWRITE_WEBP_QUALITY, 85])
bx, by, bw, bh = cv2.boundingRect((mc > 127).astype(np.uint8))
print("doorBox", [round(bx / 7.8, 2), round(by / 16.88, 2), round(bw / 7.8, 2), round(bh / 16.88, 2)])
