"""Canva AI door photo + view photo -> portal folder (facade, door-l, door-r, front, view) for the portal gate.
Dec 18 2026, the four doors inspired by invitation-digitale.tn (Porte des roses, Moucharabieh, Portail du jardin,
Porte aux ballons). Unlike canva_portal.py, the doorway is given by hand and its shape chosen:

  door_layers.py door.png view.png out_dir shape x0 y0 x1 y1 seam [edge]

shape: rect (straight top), arch (round top, radius = half the doorway width), bars (round top, and only the bright
       wrought iron of a gate becomes the leaves: the garden is seen between the bars from the start).
seam:  x where the two leaves meet; a seam on x1 gives a single leaf hinged on the left (the balloon door).
edge:  px band along the doorway's sides where flowers and leaves hang over the door: those pixels (saturated or
       green) go to front.webp, drawn above the swinging leaves.
All coordinates in door.png pixels. Prints the doorBox (percent of the 390 x 844 stage)."""
import sys
import numpy as np
import cv2

door, view, out, shape = sys.argv[1:5]
x0, y0, x1, y1, seam = map(int, sys.argv[5:10])
edge = int(sys.argv[10]) if len(sys.argv) > 10 else 0
im = cv2.imread(door)
H0, W0 = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
yy, xx = np.mgrid[0:H0, 0:W0]

box = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
if shape in ("arch", "bars"):
    r = (x1 - x0) / 2
    cx, cy = (x0 + x1) / 2, y0 + r
    box &= (yy >= cy) | ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r)
m = box.copy()
if shape == "bars":
    # painted iron: thin structures lighter than what is around them (white top-hat), plus the wide flat parts
    # (outer frame, central stiles, bottom plate) given as extra rectangles: "x0:y0:x1:y1,..." in argv[11]
    v = hsv[..., 2].astype(np.float32)
    th = v - cv2.morphologyEx(v, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
    iron = (th > 22) & (hsv[..., 1] < 90)
    for r in (sys.argv[11].split(",") if len(sys.argv) > 11 else []):
        a, b, c, d = map(int, r.split(":"))
        iron[b:d, a:c] = True
    iron = cv2.morphologyEx(iron.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(iron)
    keep = np.zeros(n, bool)
    keep[1:] = st[1:, cv2.CC_STAT_AREA] > 400  # lights and glints seen through the bars are small specks
    m = box & keep[lab]
front = np.zeros_like(m)
if edge:
    inner = cv2.erode(box.astype(np.uint8), np.ones((2 * edge + 1, 2 * edge + 1), np.uint8)).astype(bool)
    band = box & ~inner
    flowers = (hsv[..., 1] > 38) | ((hsv[..., 0] > 30) & (hsv[..., 0] < 95) & (hsv[..., 1] > 20))
    flowers = cv2.morphologyEx(flowers.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
    front = band & flowers
    m = m & ~front
hole = box.astype(np.uint8) * 255
mk = cv2.GaussianBlur(m.astype(np.uint8) * 255, (0, 0), 0.8)
fr = cv2.GaussianBlur(front.astype(np.uint8) * 255, (0, 0), 0.8)
hole = cv2.GaussianBlur(hole, (0, 0), 1.0)

# stage crop: 780 x 1688, centred on the doorway, full height
S = 1688 / H0
cw = int(round(780 / S))
mid = (x0 + x1) // 2
cx0 = max(0, min(W0 - cw, int(round(mid - cw / 2))))
crop = lambda a: cv2.resize(a[:, cx0 : cx0 + cw], (780, 1688), interpolation=cv2.INTER_AREA)
imc = crop(im)
rgba = lambda a: np.dstack([imc, a])
q = [cv2.IMWRITE_WEBP_QUALITY, 86]
cv2.imwrite(f"{out}/facade.webp", rgba(255 - crop(hole)), q)
mc = crop(mk)
sx = int(round((seam - cx0) * S))
ml, mr = mc.copy(), mc.copy()
ml[:, sx:] = 0
mr[:, :sx] = 0
cv2.imwrite(f"{out}/door-l.webp", rgba(ml), q)
cv2.imwrite(f"{out}/door-r.webp", rgba(mr), q)
cv2.imwrite(f"{out}/front.webp", rgba(crop(fr)), q)
v = cv2.imread(view)
vs = max(780 / v.shape[1], 1688 / v.shape[0])
v = cv2.resize(v, None, fx=vs, fy=vs, interpolation=cv2.INTER_AREA)
oy, ox = (v.shape[0] - 1688) // 2, (v.shape[1] - 780) // 2
cv2.imwrite(f"{out}/view.webp", v[oy : oy + 1688, ox : ox + 780], [cv2.IMWRITE_WEBP_QUALITY, 84])
bx, by, bw, bh = cv2.boundingRect((crop(box.astype(np.uint8) * 255) > 127).astype(np.uint8))
print("doorBox", [round(bx / 7.8, 2), round(by / 16.88, 2), round(bw / 7.8, 2), round(bh / 16.88, 2)])
