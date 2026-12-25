"""Cuts the feather quill (Canva AI photo on flat grey) and lays it flat, nib at the left end.
Usage: python quill.py photo.png out.png"""
import sys

import cv2
import numpy as np

im = cv2.imread(sys.argv[1])[..., :3]
im = im[340:2380, :].astype(np.float32)  # the photo sits in the middle of the exported page
h, w = im.shape[:2]
# the ground is a slow gradient: fit it on what is plainly ground, then measure the distance to it
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / w
base = np.dstack([np.ones_like(xx), xx, yy, xx * yy, xx * xx, yy * yy])
keep = np.ones((h, w), bool)
band = np.abs((h - 1 - np.arange(h)[:, None]) - np.arange(w)[None, :]) < w * 0.3
keep[band] = False
A = base[keep][::97]
ground = base @ np.linalg.lstsq(A, im[keep][::97], rcond=None)[0]
diff = im - ground
dist = np.abs(diff).max(axis=2)
solid = (dist > 26).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(solid)
main = lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
near = cv2.dilate(main.astype(np.uint8), np.ones((15, 15)))
a = np.clip((dist - 9) / 42, 0, 1) * near
# solid wherever the feather or the brass is thick; the slits between the barbs stay open
core = cv2.erode(cv2.morphologyEx(main.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))), np.ones((5, 5)))
a = np.maximum(a, core)
col = ground + diff / np.maximum(a, 0.12)[..., None]
col = np.where(a[..., None] > 0.98, im, np.clip(col, 0, 255))
# warm the white a touch: the grey ground left a blue cast on the feather
grey = 1 - np.clip((col.max(2) - col.min(2) - 14) / 40, 0, 1)
col += grey[..., None] * np.array([-13, -2, 6], np.float32)
col = np.where((grey > 0.5)[..., None], col * 1.05, col)

nib, tip = (104 / 2040 * w, 1895 / 2040 * h), (1940 / 2040 * w, 113 / 2040 * h)
ang = np.degrees(np.arctan2(tip[1] - nib[1], tip[0] - nib[0]))
length = np.hypot(tip[0] - nib[0], tip[1] - nib[1])
s = 1300 / length
M = cv2.getRotationMatrix2D(nib, ang, s)
M[:, 2] += np.array([20 - nib[0], 200 - nib[1]])
pre = np.dstack([np.clip(col, 0, 255) * a[..., None], a * 255])
pre = cv2.GaussianBlur(pre, (0, 0), 0.35 / s)
out = cv2.warpAffine(pre, M, (1360, 400), flags=cv2.INTER_AREA)
al = out[..., 3:]
rgb = np.where(al > 0, out[..., :3] * 255 / np.maximum(al, 1), 0)


def shape(points):
    """Soft-edged mask of a polygon, in the pixels of the result."""
    m = np.zeros((400 * 4, 1360 * 4), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(points, np.float32) * 4).astype(np.int32)], 255)
    return cv2.resize(m, (1360, 400), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255


# the clear shaft of the quill lets the grey through: keep it whole, as horn
raw = cv2.warpAffine(im, M, (1360, 400), flags=cv2.INTER_AREA)
horn = shape([(275, 179), (345, 177), (470, 169), (600, 156), (600, 182), (470, 187), (345, 197), (275, 197)])
lum = raw.mean(axis=2, keepdims=True)
tint = np.clip(lum * np.array([0.80, 0.98, 1.05]) + np.array([14, 18, 20]), 0, 255)
rgb = rgb * (1 - horn) + np.where(al > 250, rgb, tint) * horn
al = np.maximum(al, horn * 255)
# the shadow of the photo goes: the page draws its own
cast = shape(
    [(0, 199.4), (18, 199.4), (45, 204.5), (66, 210), (83, 214), (104, 211), (147, 204), (149, 209.5), (174, 209.5), (175, 204)]
    + [(249, 204.5), (251, 207), (276, 207), (277, 198), (338, 198.5), (350, 206), (350, 400), (0, 400)]
)
al = al * (1 - cast)
cv2.imwrite(sys.argv[2], np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8))
