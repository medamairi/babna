"""Dec 18 2026: assets of the two object openings (Canva AI photos, cut with rembg BiRefNet):
  bougies/  lit.webp, out.webp (the same cake before and after the candles are blown out, stage crop 780 x 1688),
            view.webp (= lit, the hero's veil) and flames.json (the flame tips, percent of the stage)
  bouteille/ view.webp (the empty beach), bottle.webp + cork.webp (same canvas: the cork pops out of the neck),
            scroll.webp (the parchment that comes out of the bottle)
Usage: photo_objects.py src_dir out_root"""
import sys, json
import numpy as np
import cv2

src, root = sys.argv[1:3]
q = [cv2.IMWRITE_WEBP_QUALITY, 86]


def stage(im, cx):
    H0, W0 = im.shape[:2]
    S = 1688 / H0
    cw = int(round(780 / S))
    x0 = max(0, min(W0 - cw, int(round(cx - cw / 2))))
    return cv2.resize(im[:, x0 : x0 + cw], (780, 1688), interpolation=cv2.INTER_AREA), x0, S


lit = cv2.imread(f"{src}/p5.png")
out = cv2.imread(f"{src}/s4.png")
a, x0, S = stage(lit, 560)
b, _, _ = stage(out, 560)
cv2.imwrite(f"{root}/bougies/lit.webp", a, q)
cv2.imwrite(f"{root}/bougies/out.webp", b, q)
cv2.imwrite(f"{root}/bougies/view.webp", a, [cv2.IMWRITE_WEBP_QUALITY, 82])
# flame tips: the brightest blobs above the top tier
v = cv2.cvtColor(lit, cv2.COLOR_BGR2HSV)[..., 2].copy()
v[240:] = 0
v[:100] = 0
v[:, :430] = 0
v[:, 660:] = 0
_, th = cv2.threshold(v, 245, 255, cv2.THRESH_BINARY)
n, lab, st, cen = cv2.connectedComponentsWithStats(th)
flames = []
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 8:
        fx, fy = cen[i]
        flames.append([round(float(fx - x0) * S / 7.8, 2), round(float(fy) * S / 16.88, 2)])
flames.sort()
json.dump(flames, open(f"{root}/bougies/flames.json", "w"))
print("flames", flames)

beach = cv2.imread(f"{src}/s5.png")
c, _, _ = stage(beach, 540)
cv2.imwrite(f"{root}/bouteille/view.webp", c, [cv2.IMWRITE_WEBP_QUALITY, 84])
bot = cv2.imread(f"{src}/cut_p6.png", cv2.IMREAD_UNCHANGED)
bot[945:, 860:, 3] = 0  # a pebble the cut kept under the neck
hsv = cv2.cvtColor(bot[..., :3], cv2.COLOR_BGR2HSV)
cork = np.zeros(bot.shape[:2], bool)
cork[770:940, 880:1040] = True
cork &= (hsv[..., 0] > 5) & (hsv[..., 0] < 28) & (hsv[..., 1] > 70) & (bot[..., 3] > 100)
cork = cv2.morphologyEx(cork.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool)
ys, xs = np.where(bot[..., 3] > 10)
bx0, by0, bx1, by1 = xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5
ck = bot.copy()
ck[..., 3] = np.where(cork, bot[..., 3], 0)
bo = bot.copy()
bo[..., 3] = np.where(cork, 0, bot[..., 3])
cv2.imwrite(f"{root}/bouteille/bottle.webp", bo[by0:by1, bx0:bx1], q)
cv2.imwrite(f"{root}/bouteille/cork.webp", ck[by0:by1, bx0:bx1], q)
print("bottle box in the photo (1080 x 1440)", [int(bx0), int(by0), int(bx1), int(by1)])
sc = cv2.imread(f"{src}/cut_t6.png", cv2.IMREAD_UNCHANGED)
ys, xs = np.where(sc[..., 3] > 10)
sc = sc[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
sc = cv2.resize(sc, (720, int(round(sc.shape[0] * 720 / sc.shape[1]))), interpolation=cv2.INTER_AREA)
cv2.imwrite(f"{root}/bouteille/scroll.webp", sc, q)
print("scroll", sc.shape)
