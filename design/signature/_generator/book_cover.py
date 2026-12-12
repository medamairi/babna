"""Cover art for the Hikayetna book film (Dec 12 2026, Mohamed: "look at this book how it opens, our book needs
to be the same, even the cover"). His reference: an ivory cloth book with gilt filigree corners, a lobed gilt
cartouche and a painted botanical sprig in the middle, gold corner caps. Drawn here from scratch (spirals,
lobed frame, our own Redouté-era jasmine plate from public/signature/flora, NYPL public domain).

Writes into <out> (default _generator/book): cover-col.jpg (colour, aged ivory + gilt + painted sprig), cover-gold.png (gilt mask, white =
gold, used for metal and relief in Blender), spine-col.png / spine-gold.png, page.jpg (aged leaf).
Run: python3 book_cover.py <out>
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "book")
os.makedirs(OUT, exist_ok=True)
S = 2  # supersampling
W, H = 1400, 1960
rng = np.random.default_rng(7)


def noise(w, h, scale, octaves=5, seed=0):
    r = np.random.default_rng(seed)
    acc = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        cw, ch = max(2, int(w / scale * 2 ** o)), max(2, int(h / scale * 2 ** o))
        layer = Image.fromarray((r.random((ch, cw)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        acc += np.asarray(layer, float) / 255 * amp
        tot += amp
        amp *= 0.5
    return acc / tot


# ------------------------------------------------------------------ gilt drawing
class Gilt:
    def __init__(self, w, h):
        self.im = Image.new("L", (w * S, h * S), 0)
        self.d = ImageDraw.Draw(self.im)

    def line(self, pts, w):
        pts = [(x * S, y * S) for x, y in pts]
        self.d.line(pts, fill=255, width=int(w * S), joint="curve")
        r = w * S / 2
        for x, y in (pts[0], pts[-1]):
            self.d.ellipse((x - r, y - r, x + r, y + r), fill=255)

    def taper(self, pts, w0, w1):
        n = len(pts)
        for i in range(n - 1):
            w = w0 + (w1 - w0) * i / (n - 1)
            self.line([pts[i], pts[i + 1]], w)

    def dot(self, x, y, r):
        self.d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=255)

    def poly(self, pts):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=255)

    def leaf(self, x, y, ang, ln, wd):
        """Teardrop leaf pointing along ang."""
        pts = []
        for i in range(25):
            t = i / 24 * math.pi
            px = ln * (1 - math.cos(t)) / 2
            py = wd * math.sin(t) * (1 - (1 - math.cos(t)) / 2) ** 0.6 / 2
            pts.append((px, py))
        pts += [(px, -py) for px, py in reversed(pts)]
        c, s = math.cos(ang), math.sin(ang)
        self.poly([(x + px * c - py * s, y + px * s + py * c) for px, py in pts])

    def done(self):
        return self.im.resize((self.im.width // S, self.im.height // S), Image.LANCZOS)


def spiral(x, y, ang, r0, turns, hand=1, k=0.22):
    """Log spiral starting at (x, y) heading ang, curling in."""
    pts = []
    # centre of curvature to the side of the heading
    cx = x + r0 * math.cos(ang + hand * math.pi / 2)
    cy = y + r0 * math.sin(ang + hand * math.pi / 2)
    a0 = math.atan2(y - cy, x - cx)
    n = int(60 * turns)
    for i in range(n + 1):
        t = i / n * turns * math.tau
        r = r0 * math.exp(-k * t)
        a = a0 + hand * t
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def corner(g, flip_x, flip_y):
    """Arabesque filigree in one corner, drawn for the top-left and mirrored."""

    def P(pts):
        return [(W - x if flip_x else x, H - y if flip_y else y) for x, y in pts]

    def A(a):
        # mirror a heading
        dx, dy = math.cos(a), math.sin(a)
        if flip_x:
            dx = -dx
        if flip_y:
            dy = -dy
        return math.atan2(dy, dx)

    hx = -1 if flip_x else 1
    hy = -1 if flip_y else 1
    hand = 1 if hx * hy > 0 else -1
    # a solid quarter fan in the corner, scalloped, with a pierced ring (like a gilt cornerpiece)
    fan = [(0, 0)]
    for i in range(121):
        a = i / 120 * math.pi / 2
        r = 120 + 12 * math.cos(a * 12)
        fan.append((60 + r * math.cos(a), 60 + r * math.sin(a)))
    g.poly(P(fan))
    # the main stem: a sweeping S from the corner along the diagonal
    stem = []
    for i in range(60):
        t = i / 59
        x = 120 + 300 * t + 40 * math.sin(t * math.pi)
        y = 120 + 300 * t - 40 * math.sin(t * math.pi)
        stem.append((x, y))
    g.taper(P(stem), 15, 7)
    # big volutes off the stem, along the top and the side edges
    g.taper(spiral(*P([(250, 120)])[0], A(0.0), 80, 1.4, -hand), 12, 4)
    g.taper(spiral(*P([(120, 250)])[0], A(math.pi / 2), 80, 1.4, hand), 12, 4)
    g.taper(spiral(*P([(330, 255)])[0], A(-0.4), 56, 1.3, -hand), 10, 3)
    g.taper(spiral(*P([(380, 300)])[0], A(0.9), 40, 1.3, hand), 8, 3)
    g.taper(spiral(*P([(255, 330)])[0], A(math.pi / 2 + 0.4), 56, 1.3, hand), 10, 3)
    g.taper(spiral(*P([(300, 380)])[0], A(0.67), 40, 1.3, -hand), 8, 3)
    # long tendrils running along the edges, ending in curls
    run1 = [(200 + i * 6, 118 + 22 * math.sin(i / 10)) for i in range(70)]
    g.taper(P(run1), 8, 4)
    g.taper(spiral(*P([run1[-1]])[0], A(0.3), 22, 1.4, hand), 4, 2)
    run2 = [(118 + 22 * math.sin(i / 10), 200 + i * 6) for i in range(70)]
    g.taper(P(run2), 8, 4)
    g.taper(spiral(*P([run2[-1]])[0], A(math.pi / 2 - 0.3), 22, 1.4, -hand), 4, 2)
    # leaves and buds
    for (x, y, a, ln) in [(250, 200, -0.9, 56), (200, 250, math.pi / 2 + 0.9 - math.pi / 2 + 1.25, 56),
                          (400, 330, -0.3, 40), (330, 400, 1.9, 40), (300, 130, 0.6, 34), (130, 300, 1.0, 34),
                          (440, 150, 0.2, 30), (150, 440, 1.4, 30)]:
        (px, py), = P([(x, y)])
        g.leaf(px, py, A(a), ln, ln * 0.42)
    for (x, y, r) in [(120, 120, 18), (430, 430, 13), (470, 115, 7), (115, 470, 7), (360, 180, 6), (180, 360, 6)]:
        (px, py), = P([(x, y)])
        g.dot(px, py, r)


def lobed_frame(g, inset, lobes=7, depth=36, w=7):
    """A cartouche with lobed (cusped) edges and pointed corners, like old gilt panels."""
    x0, y0, x1, y1 = inset, inset * 1.25, W - inset, H - inset * 1.25
    pts = []

    def edge(ax, ay, bx, by, nx, ny):
        n = lobes
        for i in range(n):
            for k in range(20):
                t = (i + k / 20) / n
                bump = math.sin(k / 20 * math.pi) * depth
                pts.append((ax + (bx - ax) * t + nx * bump, ay + (by - ay) * t + ny * bump))

    # corners pulled in (inverted arcs) so the panel has the classic notched shape
    c = 90
    edge(x0 + c, y0, x1 - c, y0, 0, -1)
    pts.append((x1 - c * 0.35, y0 + c * 0.35))
    edge(x1, y0 + c, x1, y1 - c, 1, 0)
    pts.append((x1 - c * 0.35, y1 - c * 0.35))
    edge(x1 - c, y1, x0 + c, y1, 0, 1)
    pts.append((x0 + c * 0.35, y1 - c * 0.35))
    edge(x0, y1 - c, x0, y0 + c, -1, 0)
    pts.append((x0 + c * 0.35, y0 + c * 0.35))
    pts.append(pts[0])
    g.line(pts, w)
    return pts


def fleuron(g, x, y, ang, s):
    """A small palmette on the middle of an edge."""
    c, sn = math.cos(ang), math.sin(ang)

    def R(px, py):
        return (x + px * c - py * sn, y + px * sn + py * c)

    g.leaf(*R(0, 0), ang, 70 * s, 26 * s)
    g.leaf(*R(4 * s, 0), ang - 0.7, 52 * s, 20 * s)
    g.leaf(*R(4 * s, 0), ang + 0.7, 52 * s, 20 * s)
    g.taper(spiral(*R(0, 0), ang - 1.8, 26 * s, 1.2, -1), 5 * s, 2)
    g.taper(spiral(*R(0, 0), ang + 1.8, 26 * s, 1.2, 1), 5 * s, 2)
    g.dot(*R(-10 * s, 0), 7 * s)


def cover():
    g = Gilt(W, H)
    # double rule border
    for ins, w in ((54, 8), (78, 4)):
        g.line([(ins, ins), (W - ins, ins), (W - ins, H - ins), (ins, H - ins), (ins, ins)], w)
    for fx in (0, 1):
        for fy in (0, 1):
            corner(g, fx, fy)
    lobed_frame(g, 300, lobes=6, depth=30, w=9)
    # palmettes reaching into the cartouche from its notched corners
    for fx in (0, 1):
        for fy in (0, 1):
            x = W - 330 if fx else 330
            y = H - 405 if fy else 405
            ang = math.atan2(-1 if fy else 1, -1 if fx else 1)
            fleuron(g, x, y, ang, 1.15)
    lobed_frame(g, 318, lobes=6, depth=30, w=3)
    fleuron(g, W / 2, 112, math.pi / 2, 1.0)
    fleuron(g, W / 2, H - 112, -math.pi / 2, 1.0)
    fleuron(g, 112, H / 2, 0, 1.0)
    fleuron(g, W - 112, H / 2, math.pi, 1.0)
    mask = g.done()

    # aged ivory cloth / vellum
    base = np.array([228, 214, 184], float)
    mott = noise(W, H, 90, 6, 1)[..., None]
    grain = noise(W, H, 3, 2, 2)[..., None]
    col = base * (0.93 + 0.1 * mott) * (0.97 + 0.05 * grain)
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.minimum.reduce([xx, yy, W - 1 - xx, H - 1 - yy]) / 140
    edge_dark = np.clip(1 - d, 0, 1) ** 1.6
    col = col * (1 - 0.32 * edge_dark[..., None] * np.array([0.8, 0.95, 1.15]))
    # a few soft water stains and rubbed patches
    st = noise(W, H, 420, 3, 4)
    stain = np.clip((st - 0.6) * 6, 0, 1)
    col = col * (1 - 0.06 * stain[..., None])
    img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))

    # the painted sprig in the cartouche, faded like an old watercolour
    sprig = Image.open(os.path.join(ROOT, "public/signature/flora/jasmine.webp")).convert("RGBA")
    rgb = ImageEnhance.Color(sprig.convert("RGB")).enhance(0.45)
    rgb = ImageEnhance.Brightness(rgb).enhance(1.4)
    # warm the blue-green leaves toward sage
    arr = np.asarray(rgb, float)
    arr = arr * np.array([1.1, 1.08, 0.88])
    rgb = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    a = sprig.split()[3].point(lambda v: int(v * 0.8))
    sp = Image.merge("RGBA", (*rgb.split(), a))
    th = 860
    sp = sp.resize((int(sp.width * th / sp.height), th), Image.LANCZOS)
    img.paste(sp, ((W - sp.width) // 2 + 20, (H - th) // 2 + 10), sp)

    # gilt: warm gold with a little wear (the mask is broken where the gold rubbed off)
    wear = noise(W, H, 60, 4, 9)
    m = np.asarray(mask, float) / 255
    m = m * np.clip(0.8 + (wear - 0.4) * 1.5, 0.55, 1)
    gold = np.array([196, 156, 82], float) * (0.85 + 0.3 * noise(W, H, 20, 3, 11)[..., None])
    out = np.asarray(img, float) * (1 - m[..., None]) + gold * m[..., None]
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(OUT, "cover-col.jpg"), quality=92)
    Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(OUT, "cover-gold.png"))


def spine():
    """Spine: same ivory, raised bands outlined in gold."""
    w, h = 280, 1960
    base = np.array([228, 216, 190], float)
    col = base * (0.92 + 0.1 * noise(w, h, 60, 5, 21))[..., None]
    g = Gilt(w, h)
    for y in (300, 620, 1340, 1660):
        g.line([(20, y - 14), (w - 20, y - 14)], 4)
        g.line([(20, y + 14), (w - 20, y + 14)], 4)
    for y0, y1 in ((330, 590), (1370, 1630)):
        cy = (y0 + y1) / 2
        g.leaf(w / 2, cy - 90, math.pi / 2, 180, 60)
        g.dot(w / 2, cy - 100, 9)
    for y in (700, 1260):
        g.line([(40, y), (w - 40, y)], 3)
    m = np.asarray(g.done(), float) / 255
    gold = np.array([196, 156, 82], float)
    out = col * (1 - m[..., None]) + gold * m[..., None]
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(OUT, "spine-col.png"))
    Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(OUT, "spine-gold.png"))


def page():
    """The leaves: the same aged parchment as the invitation page, so the last frame melts into it."""
    p = Image.open(os.path.join(ROOT, "public/signature/aged/parchment.webp")).convert("RGB")
    # one tile stretched over the whole leaf (no visible repeat), cropped to the page
    im = p.resize((1960, 1960), Image.BICUBIC).crop((280, 0, 1680, 1960))
    # darker toward the edges of the leaf, as old pages are
    arr = np.asarray(im, float)
    yy, xx = np.mgrid[0:1960, 0:1400]
    d = np.minimum.reduce([xx, yy, 1399 - xx, 1959 - yy]) / 120
    arr = arr * (1 - 0.18 * np.clip(1 - d, 0, 1)[..., None] ** 2)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(os.path.join(OUT, "page.jpg"), quality=92)


if __name__ == "__main__":
    cover()
    page()
    print("ok", OUT)
