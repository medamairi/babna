# Sceau de minuit (SG42, Dec 20 2026, after a reel Mohamed shared): an ivory envelope whose pointed flap is edged in
# gold filigree and closed by a navy wax seal. On the tap the seal and flap fold up together, a navy card in a baroque
# gold frame rises out of the pocket and grows to fill the screen.
# Inputs, Canva AI (Pro), 9:16 at 1350 x 2400: the closed envelope and the framed navy card.
#   python3 design/signature/_generator/real/sealed_layers.py minuit envelope.png card.png
# -> public/signature/sealed/<name>/{closed,flap,body,card}.webp, and the flap geometry for SEALED_GEO in
#    src/components/invitation/signature/SealedGate.tsx.
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
# per envelope, in source pixels: the flap's left corner, tip and right corner (the fold line, measured on its shadow)
GEO = {"minuit": {"flap": ((0, 655), (676, 1175), (1350, 690))}}

name, env_src, card_src = sys.argv[1:4]
g = GEO[name]
out = f"public/signature/sealed/{name}"
os.makedirs(out, exist_ok=True)
src = Image.open(env_src).convert("RGB").resize((1350, 2400), Image.LANCZOS)
a = np.asarray(src)
k = W / 1350

# the wax seal: the navy blob (plus the gold rose stamped in it = its filled outline)
hsv = cv2.cvtColor(a, cv2.COLOR_RGB2HSV)
navy = ((hsv[..., 0] > 95) & (hsv[..., 0] < 135) & (hsv[..., 1] > 60)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(navy)
i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
seal = (lab == i).astype(np.uint8) * 255
cnts, _ = cv2.findContours(seal, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
seal = np.zeros_like(seal)
cv2.drawContours(seal, cnts, -1, 255, -1)
seal = cv2.dilate(seal, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
sx, sy, sw, sh = cv2.boundingRect(seal)

# the flap: everything above the fold line, plus the seal on its tip and the ends of its gold filigree that the
# picture lets run a little past the fold
L, T, R = g["flap"]
fm = Image.new("L", (1350, 2400), 0)
ImageDraw.Draw(fm).polygon([(0, 0), (1350, 0), R, T, L], fill=255)
fa = np.asarray(fm)
ai = a.astype(np.int16)
gold = (((ai[..., 0] - ai[..., 2]) > 38) & (ai[..., 0] > 90)).astype(np.uint8) * 255
gold = cv2.dilate(gold, np.ones((3, 3), np.uint8))
gn, gl, gst, _ = cv2.connectedComponentsWithStats(gold)
spill = np.zeros_like(gold)
for j in range(1, gn):
    part = gl == j
    if (fa[part] > 0).any() and (fa[part] == 0).any():
        spill[part] = 255
spill = cv2.bitwise_and(spill, 255 - fa)
spill = cv2.dilate(spill, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
flap_m = np.maximum(np.maximum(fa, seal), spill)

# the pocket under the seal and the gold ends: paper copied from just below (same embossing), feathered in; wide
# enough to take the seal's shadow too
hole = cv2.bitwise_and(seal, 255 - fa)
hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (131, 131)))
hole = cv2.bitwise_and(hole, 255 - fa)
hole = np.maximum(hole, cv2.dilate(spill, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))))
dy = sh + 40
patch = np.roll(a, -dy, axis=0)
soft = cv2.GaussianBlur(hole, (0, 0), 6).astype(np.float32)[..., None] / 255
body_rgb = (a * (1 - soft) + patch * soft).astype(np.uint8)

def save(img: Image.Image, path: str, q=82):
    img.save(path, quality=q, method=6)

closed = src.resize((W, H), Image.LANCZOS)
save(closed, f"{out}/closed.webp", 80)

flap = src.copy()
flap.putalpha(Image.fromarray(flap_m).filter(ImageFilter.GaussianBlur(0.8)))
fh_src = max(sy + sh, int(np.nonzero(flap_m.any(1))[0].max()) + 1)
flap = flap.resize((W, H), Image.LANCZOS)
fh = int((fh_src + 6) * k)
save(flap.crop((0, 0, W, fh)), f"{out}/flap.webp", 84)

body = Image.fromarray(body_rgb)
body.putalpha(Image.eval(fm.filter(ImageFilter.GaussianBlur(0.8)), lambda v: 255 - v))
# the flap's own pixels (its seal and gold ends below the fold) also leave the closed still with it
save(body.resize((W, H), Image.LANCZOS), f"{out}/body.webp")

card = Image.open(card_src).convert("RGB").resize((W, H), Image.LANCZOS)
save(card, f"{out}/card.webp", 82)

pct = lambda v, d: round(100 * v / d, 2)
print(f"{name}: {{ tip: [{pct(T[0], 1350)}, {pct(T[1], 2400)}], flapH: {pct(fh, H)}, seal: [{pct(sx + sw / 2, 1350)}, {pct(sy + sh / 2, 2400)}, {pct(sw, 1350)}] }},")
