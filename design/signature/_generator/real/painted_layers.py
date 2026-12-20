# Rivage peint (SG39, Dec 20 2026, after an Instagram reel Mohamed shared): an envelope painted in oil (a Mediterranean
# coast) tied with a satin ribbon. On the tap the bow unties and the ribbon slides away, the pointed top flap folds up,
# a card rises out of the pocket and the camera moves into the painting, which becomes the frame around the names.
# Inputs, all Canva AI (Pro), 9:16: the envelope with its ribbon, the same envelope repainted without it (Canva edit
# of the first one, so both line up), and the painted frame the envelope opens onto.
#   python3 design/signature/_generator/real/painted_layers.py matin closed.png plain.png view.png
# -> public/signature/painted/<name>/{closed,body,flap,ribbon,view}.webp, and the geometry to copy into
#    PAINTED_GEO in src/components/invitation/signature/PaintedGate.tsx (flap tip, ribbon box), in % of the frame.
import sys, os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
# per palette, in pixels of the source (1350 x 2400): the envelope inside its deckled edge (9:16 box), and the flap:
# its top-left corner, tip and top-right corner, as painted on the ribbon-free version
GEO = {
    "matin": {"box": (40, 70, 1312, 2331), "flap": ((30, 76), (666, 712), (1324, 76)), "band": (482, 596), "bow": [[(250, 850), (280, 740), (320, 720), (410, 745), (490, 830), (522, 880), (480, 910), (400, 902), (300, 885)], [(570, 850), (620, 780), (750, 740), (805, 760), (820, 885), (750, 920), (620, 912)], [(502, 885), (540, 915), (450, 1020), (380, 1110), (322, 1190), (300, 1240), (262, 1355), (212, 1315), (222, 1240), (310, 1155), (372, 1065), (450, 955)], [(546, 898), (612, 928), (712, 1020), (754, 1110), (752, 1200), (792, 1250), (848, 1322), (782, 1412), (718, 1342), (690, 1202), (678, 1132), (628, 1032), (558, 972)]], "sprig": [(345, 645), (410, 605), (480, 605), (570, 570), (685, 620), (675, 755), (620, 812), (550, 870), (480, 850), (390, 795), (345, 720)]},
    # sunset: a Canva edit of the morning still, so the same envelope and band; the bow came out a little different,
    # so its own outline (loops, left tail, right tail), measured on a 0.6x crop of the frame at (150, 500)
    "soleil": {"bow": [[(250, 817), (333, 713), (483, 747), (547, 808), (633, 747), (787, 730), (820, 833), (803, 920), (650, 937), (550, 937), (483, 937), (350, 920)], [(480, 893), (560, 937), (417, 1137), (337, 1303), (287, 1357), (213, 1340), (237, 1200), (333, 1000), (400, 937)], [(557, 910), (650, 917), (725, 947), (770, 1050), (833, 1200), (857, 1333), (817, 1387), (743, 1343), (660, 1173), (580, 1037)]]},
    # night: the ribbon runs across (rows), the bow sits on the flap tip; polygons measured on a 950 x 1050 crop of
    # the source at (200, 600), converted to frame pixels below
    "nuit": {"box": (16, 20, 1336, 2367), "flap": ((16, 296), (680, 1010), (1336, 300)), "bandY": (1000, 1150), "crop": (200, 600),
             "bow": [[(160, 330), (210, 322), (300, 345), (440, 420), (450, 470), (380, 500), (300, 530), (180, 500), (160, 470)],
                     [(540, 420), (640, 350), (760, 322), (805, 330), (810, 470), (760, 505), (640, 505), (560, 485)],
                     [(445, 410), (545, 410), (550, 515), (440, 515)],
                     [(440, 480), (475, 505), (300, 725), (145, 950), (110, 940), (70, 760), (250, 555), (360, 515)],
                     [(530, 490), (600, 515), (765, 640), (905, 780), (855, 960), (815, 950), (700, 785), (555, 565)]],
             "sprig": [(320, 170), (440, 115), (520, 105), (585, 115), (725, 255), (650, 335), (605, 425), (480, 425), (380, 385), (330, 285)]},
}

name, closed_src, plain_src, view_src = sys.argv[1:5]
if len(sys.argv) > 5:  # measured on a new picture: "x0,y0,x1,y1 lx,ly tx,ty rx,ry"
    bx = tuple(int(v) for v in sys.argv[5].split(","))
    fl = tuple(tuple(int(v) for v in p.split(",")) for p in sys.argv[6:9])
    GEO[name] = {"box": bx, "flap": fl}
GEO["soleil"] = {**GEO["matin"], **GEO["soleil"]}
g = GEO[name]
if "crop" in g:  # polygons and band given in source pixels of a crop: convert them to frame pixels
    cx, cy = g["crop"]
    bx0_, by0_, bx1_, by1_ = g["box"]
    fx = lambda p: (round((p[0] + cx - bx0_) * W / (bx1_ - bx0_)), round((p[1] + cy - by0_) * H / (by1_ - by0_)))
    g["bow"] = [[fx(p) for p in poly] for poly in g["bow"]]
    g["sprig"] = [fx(p) for p in g["sprig"]]
if "bandY" in g:
    g["bandY"] = tuple(round((v - g["box"][1]) * H / (g["box"][3] - g["box"][1])) for v in g["bandY"])
out = f"public/signature/painted/{name}"
os.makedirs(out, exist_ok=True)

x0, y0, x1, y1 = g["box"]
sx, sy = W / (x1 - x0), H / (y1 - y0)


def frame(src: str) -> Image.Image:
    im = Image.open(src).convert("RGB")
    if im.size != (1350, 2400):
        im = im.resize((1350, 2400), Image.LANCZOS)
    return im.crop(g["box"]).resize((W, H), Image.LANCZOS)


def to_frame(p):
    return (round((p[0] - x0) * sx), round((p[1] - y0) * sy))


closed, plain = frame(closed_src), frame(plain_src)

# the ribbon = its straight vertical band (x from..to, frame pixels), plus the bow: satin (pale, little colour) inside
# polygons drawn around each loop and tail on a grid of the closed still ("bow", frame pixels; rocks and clouds are
# pale too, so the colour alone is not enough), and the sprig of jasmine whole ("sprig" polygon)
hsv = cv2.cvtColor(np.asarray(closed), cv2.COLOR_RGB2HSV).astype(np.int16)
# not satin: the sea and sky (blue, teal), foliage (green), rock and earth (orange-brown, saturated), deep shadow
hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
if name == "nuit":  # gold satin on a night-blue painting: only the blues and the darkest shadows are "not satin"
    other = ((sat > 35) & (hue > 70) & (hue < 140)) | (val < 45)
elif name == "soleil":  # peach satin: the sea and leaves, strong colour (rock, oleander) and deep shadow are not satin
    other = ~(((hue <= 22) | (hue >= 165)) & (sat < 160) & (val > 110))
else:
    other = ((sat > 55) & (hue > 75) & (hue < 135)) | ((sat > 60) & (hue >= 35) & (hue <= 75)) | (sat > 95) | (val < 60)
area = np.zeros((H, W), np.uint8)
for poly in g["bow"]:
    cv2.fillPoly(area, [np.array(poly, np.int32)], 255)
keep = area.copy()
keep[other] = 0
keep = cv2.morphologyEx(keep, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
keep = cv2.bitwise_and(keep, area)
if name == "nuit":  # the jasmine sprig without the night sky around it (its leaves are greener than the sky)
    sp = np.zeros((H, W), np.uint8)
    cv2.fillPoly(sp, [np.array(g["sprig"], np.int32)], 255)
    sp[(sat > 35) & (hue >= 92) & (hue < 140)] = 0
    sp = cv2.morphologyEx(sp, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    keep = cv2.bitwise_or(keep, sp)
else:
    cv2.fillPoly(keep, [np.array(g["sprig"], np.int32)], 255)
nh, labh, sth, _ = cv2.connectedComponentsWithStats(255 - keep)
for i in range(1, nh):  # shadows in the satin folds
    if sth[i, cv2.CC_STAT_AREA] < 1500:
        keep[labh == i] = 255
keep = cv2.morphologyEx(keep, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
if "band" in g:  # a vertical ribbon (columns)
    bx0, bx1 = g["band"]
    keep[:, bx0:bx1] = 255
else:  # a ribbon across the envelope (rows)
    by0, by1 = g["bandY"]
    keep[by0:by1, :] = 255
keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
soft = cv2.GaussianBlur(keep, (0, 0), 2.2)
m = Image.fromarray(soft)

# the envelope under the ribbon: the ribbon-free picture where the ribbon was, the original everywhere else, so the
# envelope + ribbon layers add up to the closed still exactly
# (the whole bow outline, widened: the satin's pale edges fall outside the colour test and would stay as ghost arcs)
under = cv2.bitwise_or(keep, cv2.dilate(area, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))))
# plus any smooth satin-coloured stroke near the bow that the ribbon-free picture does not have
cl_, pl_ = np.asarray(closed).astype(np.int16), np.asarray(plain).astype(np.int16)
diff = np.abs(cv2.GaussianBlur(cl_, (0, 0), 3) - cv2.GaussianBlur(pl_, (0, 0), 3)).sum(2)
gray = cv2.GaussianBlur(cv2.cvtColor(np.asarray(closed), cv2.COLOR_RGB2GRAY).astype(np.float32), (0, 0), 2)
grad = cv2.GaussianBlur(np.hypot(cv2.Sobel(gray, cv2.CV_32F, 1, 0), cv2.Sobel(gray, cv2.CV_32F, 0, 1)), (0, 0), 4)
satin_col = {
    "matin": (sat < 70) & (val > 160),
    "soleil": ((hue <= 22) | (hue >= 165)) & (sat < 160) & (val > 110),
    "nuit": (hue >= 8) & (hue <= 35) & (val > 100),
}[name]
near = cv2.dilate(cv2.bitwise_or(keep, area), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (81, 81))) > 0
satin = (satin_col & (diff > 40) & (grad < 30) & near).astype(np.uint8) * 255
satin = cv2.morphologyEx(satin, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
under = cv2.bitwise_or(under, cv2.dilate(satin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))))
base = Image.composite(plain, closed, Image.fromarray(cv2.GaussianBlur(cv2.dilate(under, np.ones((25, 25), np.uint8)), (0, 0), 8)))

ribbon = closed.copy()
ribbon.putalpha(m)
rb = Image.fromarray(keep).getbbox()
rb = (max(rb[0] - 8, 0), max(rb[1] - 8, 0), min(rb[2] + 8, W), min(rb[3] + 8, H))
ribbon.crop(rb).save(f"{out}/ribbon.webp", quality=86, method=6)

L, T, R = (to_frame(p) for p in g["flap"])
flap_poly = [(0, 0), (W, 0), (W, R[1]), T, (0, L[1])]
fm = Image.new("L", (W, H), 0)
ImageDraw.Draw(fm).polygon(flap_poly, fill=255)
fm = fm.filter(ImageFilter.GaussianBlur(0.8))
flap = base.copy()
flap.putalpha(fm)
ft = T[1] + 8
flap.crop((0, 0, W, ft)).save(f"{out}/flap.webp", quality=84, method=6)

body = base.copy()
body.putalpha(Image.eval(fm, lambda v: 255 - v))
body.save(f"{out}/body.webp", quality=82, method=6)

closed.save(f"{out}/closed.webp", quality=80, method=6)
Image.open(view_src).convert("RGB").resize((1350, 2400), Image.LANCZOS).resize((W, H), Image.LANCZOS).save(
    f"{out}/view.webp", quality=80, method=6
)
pct = lambda v, d: round(100 * v / d, 2)
print(
    f'{name}: {{ tip: [{pct(T[0], W)}, {pct(T[1], H)}], corners: [{pct(L[1], H)}, {pct(R[1], H)}], flapH: {pct(ft, H)}, '
    f"ribbon: [{pct(rb[0], W)}, {pct(rb[1], H)}, {pct(rb[2] - rb[0], W)}, {pct(rb[3] - rb[1], H)}] }},"
)
