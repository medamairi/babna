"""Paper of the printable gift cards (Dec 23 2026, Mohamed: "related to the template, printable, like a traditional
one"): A5 at 300 dpi plus 3 mm of bleed on each side = 1819 x 2551 px, one per template and palette, made from the
template's own artwork. The words are drawn on top by src/lib/cards/art-draw.ts, in the box given by art.ts.
Run from the repo root:
  npx tsx design/signature/_generator/card/list.ts
  python3 design/signature/_generator/card/paper_cards.py [SG1 SG38 ...]"""
import json
import os
import random
import sys
from multiprocessing import Pool

from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H = 1819, 2551
SG = "public/signature/"
OUT = SG + "card/"
PALETTES = json.load(open(os.path.join(os.path.dirname(__file__), "palettes.json")))
FOIL = ("#8A6432", "#D9B871", "#F4DFA6", "#C79C55")
IVORY = (250, 242, 226)


def rgb(h):
    return tuple(int(h[k : k + 2], 16) for k in (1, 3, 5))


def load(path, mode="RGBA"):
    return Image.open(SG + path + ".webp").convert(mode)


def blur(img, r):
    """Wide blur at quarter size, same look, much faster."""
    small = img.resize((max(1, img.width // 4), max(1, img.height // 4)), Image.BOX)
    return small.filter(ImageFilter.GaussianBlur(r / 4)).resize(img.size, Image.BICUBIC)


def mirror_tile(tile, w, h):
    """Fills w x h with a texture, every other tile flipped so that no seam shows."""
    out = Image.new("RGB", (w, h))
    tw, th = tile.size
    for j in range(h // th + 1):
        for i in range(w // tw + 1):
            t = tile.transpose(Image.FLIP_LEFT_RIGHT) if i % 2 else tile
            t = t.transpose(Image.FLIP_TOP_BOTTOM) if j % 2 else t
            out.paste(t, (i * tw, j * th))
    return out


def paper(tint):
    """Cotton paper in a colour. The grain is brought to white first, so that the tint comes out as given."""
    grain = load("real/velours/paper", "RGB")
    mean = [sum(c.histogram()[i] * i for i in range(256)) / (grain.width * grain.height) for c in grain.split()]
    grain = Image.merge("RGB", [c.point(lambda v, m=m: min(255, round(v * 250 / m))) for c, m in zip(grain.split(), mean)])
    return ImageChops.multiply(mirror_tile(grain, W, H), Image.new("RGB", (W, H), tint))


def put(card, art, x, y, shadow=0.32, spread=12):
    """Lays a cut-out on the card, its top left corner at x, y, with a soft contact shadow."""
    x, y = round(x), round(y)
    if shadow:
        shade = Image.new("L", (W, H), 0)
        shade.paste(art.getchannel("A").point(lambda a: a * shadow), (x + 8, y + 14))
        card.paste((60, 40, 30), (0, 0), blur(shade, spread))
    card.paste(art, (x, y), art)


def piece(name, height, angle=0, flip=False):
    f = load("flora/" + name)
    if flip:
        f = f.transpose(Image.FLIP_LEFT_RIGHT)
    f = f.resize((round(f.width * height / f.height), height), Image.LANCZOS)
    return f.rotate(angle, Image.BICUBIC, expand=True) if angle else f


def flower(card, name, height, x, y, angle=0, flip=False, shadow=0.32):
    """A flower of the template centred on x, y."""
    f = piece(name, height, angle, flip)
    put(card, f, x - f.width / 2, y - f.height / 2, shadow)


def cluster(card, names, corner, s=520, inset=70):
    """A bouquet growing out of a corner (tl, tr, bl, br): two sprays along the edges, one across, stems outside."""
    a, b = names[0], names[-1]
    tile = Image.new("RGBA", (1100, 1100), (0, 0, 0, 0))
    for name, h, x, y, angle, flip in (
        (b, round(s * 0.92), s * 0.62, s * 0.2, -112, False),
        (b, round(s * 0.92), s * 0.2, s * 0.66, 202, True),
        (a, s, s * 0.36, s * 0.38, -135, False),
    ):
        f = piece(name, h, angle, flip)
        shade = Image.new("L", tile.size, 0)
        at = (round(x + inset - f.width / 2), round(y + inset - f.height / 2))
        shade.paste(f.getchannel("A").point(lambda v: v * 0.3), (at[0] + 4, at[1] + 10))
        dark = Image.new("RGBA", tile.size, (50, 35, 25, 0))
        dark.putalpha(blur(shade, 12))
        tile = Image.alpha_composite(tile, dark)
        layer = Image.new("RGBA", tile.size, (0, 0, 0, 0))
        layer.paste(f, at)
        tile = Image.alpha_composite(tile, layer)
    if corner[1] == "r":
        tile = tile.transpose(Image.FLIP_LEFT_RIGHT)
    if corner[0] == "b":
        tile = tile.transpose(Image.FLIP_TOP_BOTTOM)
    card.paste(tile, (W - 1100 if corner[1] == "r" else 0, H - 1100 if corner[0] == "b" else 0), tile)


def gold_line(card, draw_shape, width, gold=FOIL):
    """Strokes a shape in foil: `draw_shape(draw, fill, width)` on a double-size mask, a slanted gradient through it."""
    mask = Image.new("L", (W * 2, H * 2), 0)
    draw_shape(ImageDraw.Draw(mask), 255, width * 2)
    mask = mask.resize((W, H), Image.LANCZOS)
    foil = Image.new("RGB", (len(gold) * 2 + 1, 1))
    for i in range(foil.width):
        foil.putpixel((i, 0), rgb(gold[i % len(gold)]))
    foil = foil.resize((W * 2, H), Image.BICUBIC).transform((W, H), Image.AFFINE, (1, 0.25, 0, 0, 1, 0))
    card.paste(foil, (0, 0), mask)


def foil_of(p):
    g = p["gold"]
    return (g[0], g[1], g[2], g[1])


def frame(card, gold, inset=104, radius=0, lines=((0, 1.2), (22, 0.5))):
    def shape(d, fill, w):
        for more, k in lines:
            i = inset + more
            d.rounded_rectangle([v * 2 for v in (i, i, W - i, H - i)], radius * 2, outline=fill, width=max(2, round(w * k)))

    gold_line(card, shape, 5, gold)


def arch_points(x0, top, x1, bottom):
    """Outline of a round arch, for polygons and lines."""
    import math

    r, cx = (x1 - x0) / 2, (x0 + x1) / 2
    pts = [(x0, bottom)]
    pts += [(cx - r * math.cos(math.pi * i / 90), top + r - r * math.sin(math.pi * i / 90)) for i in range(91)]
    return pts + [(x1, bottom)]


def window(card, img, box, gold, shape="arch"):
    """The template's scene in an arched or oval window with a gold rim. `img` is cropped to fill the box."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    k = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    left, top = (img.width - w) // 2, (img.height - h) // 2
    img = img.crop((left, top, left + w, top + h)).convert("RGB")
    mask = Image.new("L", (w * 2, h * 2), 0)
    d = ImageDraw.Draw(mask)
    if shape == "oval":
        d.ellipse((0, 0, w * 2 - 1, h * 2 - 1), fill=255)
    else:
        d.polygon(arch_points(0, 0, w * 2, h * 2), fill=255)
    card.paste(img, (x0, y0), mask.resize((w, h), Image.LANCZOS))

    def ring(d, fill, lw):
        for grow, k in ((4, 2.2), (24, 0.6)):
            b = [v * 2 for v in (x0 - grow, y0 - grow, x1 + grow, y1 + grow)]
            if shape == "oval":
                d.ellipse(b, outline=fill, width=max(2, round(lw * k)))
            else:
                pts = arch_points(b[0], b[1], b[2], b[3])
                d.line(pts + pts[:2], fill=fill, width=max(2, round(lw * k)), joint="curve")

    gold_line(card, ring, 6, gold)


def vignette(card, img, width, cy, soft=60, margin=(0.12, 0.2)):
    """A scene faded into the paper, like the engraving at the foot of an old card."""
    h = round(img.height * width / img.width)
    img = img.resize((width, h), Image.LANCZOS)
    fade = Image.new("L", (width, h), 0)
    mx, my = round(width * margin[0]), round(h * margin[1])
    ImageDraw.Draw(fade).ellipse((mx, my, width - mx, h - my), fill=255)
    fade = blur(fade, soft)
    if img.mode == "RGBA":
        fade = ImageChops.multiply(fade, img.getchannel("A"))
    card.paste(img.convert("RGB"), ((W - width) // 2, cy - h // 2), fade)


def sheet_on(card, sheet, box, deckle=0, seed=1):
    """A sheet of paper lying on the background, cut straight or with the torn edge of handmade paper."""
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    x0, y0, x1, y1 = box
    if deckle:
        rnd = random.Random(seed)

        def edge(n):
            out, v = [], 0.0
            for _ in range(n):
                v = v * 0.86 + rnd.uniform(-1, 1) * deckle * 0.42
                out.append(v)
            return out

        nx, ny = (x1 - x0) // 9, (y1 - y0) // 9
        t, b, l, r = edge(nx), edge(nx), edge(ny), edge(ny)
        pts = [(x0 + i * 9, y0 + t[i]) for i in range(nx)] + [(x1 + r[i], y0 + i * 9) for i in range(ny)]
        pts += [(x1 - i * 9, y1 + b[i]) for i in range(nx)] + [(x0 + l[i], y1 - i * 9) for i in range(ny)]
        d.polygon(pts, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    else:
        d.rectangle(box, fill=255)
    shade = Image.new("L", (W, H), 0)
    shade.paste(mask.point(lambda v: v * 0.6), (4, 12))
    card.paste((20, 12, 10), (0, 0), blur(shade, 18))
    card.paste(sheet, (0, 0), mask)


def door(folder, front=True, base=None):
    layers = ["facade", "door-l", "door-r"] + (["front"] if front else [])
    out = base or Image.new("RGBA", (780, 1688), (245, 238, 228, 255))
    for name in layers:
        out = Image.alpha_composite(out, load(f"{folder}/{name}"))
    return out


def shorten(img, y0, soft=110, top=0):
    """Brings a 1080 x 1920 picture to A5: less at the top, and a band of its middle removed under a cross-fade."""
    h = round(H * 1080 / W)
    cut = 1920 - top - h
    upper, lower = img.crop((0, top, 1080, top + h)), img.crop((0, top + cut, 1080, 1920))
    mask = Image.new("L", (1080, h), 0)
    d = ImageDraw.Draw(mask)
    for y in range(h):
        d.line((0, y, 1080, y), fill=max(0, min(255, round((y - (y0 - top)) / soft * 255))))
    return Image.composite(lower, upper, mask).resize((W, H), Image.LANCZOS)


# ---- One function per kind of card. `p` holds the colours of the palette, `i` its index.


def floral(names, corners, s=520, radius=0, lines=((0, 1.2), (22, 0.5))):
    def make(p, i):
        card = paper(rgb(p["paper"]))
        frame(card, foil_of(p), radius=radius, lines=lines)
        for c in corners:
            cluster(card, names, c, s)
        return card

    return make


def bordered(names, corners, colour=None, texture=None, s=500):
    """A coloured cloth or card border around an ivory sheet, for the dark templates."""

    def make(p, i):
        if texture:
            card = texture(p, i)
        else:
            card = paper(rgb(colour or p["paper"]))
        b = 172
        sheet_on(card, paper(IVORY), (b, b, W - b, H - b))
        frame(card, FOIL, b, lines=((0, 1.4), (34, 0.9), (48, 0.45)))
        for c in corners:
            cluster(card, names, c, s)
        return card

    return make


def velvet(p, i):
    pile = load("real/velours/pocket").crop((330, 470, 620, 700)).convert("RGB")
    return mirror_tile(pile.resize((870, 690), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)), W, H)


def arched(names):
    """A tall gold arch with the roses climbing from its feet."""

    def make(p, i):
        card = paper(rgb(p["paper"]))

        def shape(d, fill, w):
            for grow, k in ((0, 1.4), (26, 0.6)):
                pts = arch_points(*[v * 2 for v in (150 + grow, 120 + grow, W - 150 - grow, H - 150 - grow)])
                d.line(pts + pts[:2], fill=fill, width=max(2, round(w * k)), joint="curve")

        gold_line(card, shape, 6, foil_of(p))
        cluster(card, names, "bl", 640)
        cluster(card, names, "br", 640)
        return card

    return make


def windowed(scene, flank, shape="arch", box=(530, 190, 1289, 960), h=520, dx=430, dy=150, tilt=64, crop=None, tint=None):
    """The template's scene in a gold window at the head of the card, its flowers on both sides."""

    def make(p, i):
        card = paper(tint if tint and i == 0 else rgb(p["paper"]))
        frame(card, foil_of(p), 100, 60)
        cy = (box[1] + box[3]) // 2 + dy
        a, b = flank[0], flank[-1]
        for side in (-1, 1):
            flower(card, b, h, W // 2 + side * dx, cy - 90, -side * tilt * 0.8, side > 0)
            flower(card, a, h, W // 2 + side * dx, cy + 60, -side * tilt * 1.2, side < 0)
        img = scene(p, i)
        window(card, img.crop(crop) if crop else img, box, foil_of(p), shape)
        return card

    return make


def footed(name, width, cy, extra):
    """The place itself at the foot of the card, faded into the paper."""

    def make(p, i):
        card = paper(rgb(p["paper"]))
        img = load(name)
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        card.paste(img, ((W - width) // 2, cy - img.height // 2), img)
        frame(card, foil_of(p))
        extra(card)
        return card

    return make


def sidi_bou_extra(card):
    flower(card, "ph-doorflowers", 760, 215, 420, 4)
    flower(card, "ph-doorflowers", 640, W - 205, 370, -4, True)


def djerba_extra(card):
    flower(card, "ph-flamingos", 330, 520, 2210, 0, shadow=0.15)


def sahara(p, i):
    card = paper(rgb(p["paper"]))
    view = load("portal/sah1/view", "RGB").crop((0, 580, 780, 1270))
    vignette(card, view, 1420, 1925, 80, (0.1, 0.16))
    frame(card, foil_of(p))
    flower(card, "ph-grove", 860, 330, 2010, 0, shadow=0.12)
    flower(card, "ph-grove", 860, W - 330, 2010, 0, True, shadow=0.12)
    return card


def palais(p, i):
    card = paper(rgb(p["paper"]))
    gold = foil_of(p)

    def shape(d, fill, w):
        for grow, k in ((0, 1.6), (24, 0.6)):
            a, b, c, e = [v * 2 for v in (300 + grow, 110 + grow, W - 300 - grow, 700)]
            d.arc((a, b, c, b + (e - b) * 2), 180, 360, fill=fill, width=max(2, round(w * k)))

    column = load("flora/pal-column")
    ch = 2060
    column = column.resize((round(column.width * ch / column.height), ch), Image.LANCZOS)
    box = column.getbbox()
    column = column.crop(box)
    gold_line(card, shape, 7, gold)
    for x in (100, W - 100 - column.width):
        put(card, column, x, 400)
    frame(card, gold, 62, lines=((0, 1),))
    for side in (-1, 1):
        flower(card, "ph-orchid", 560, W // 2 + side * 560, 2130, side * -14, side > 0)
        flower(card, "ph-calla", 540, W // 2 + side * 640, 2210, side * 10, side < 0)
    return card


def henna(p, i):
    card = paper(rgb(p["paper"]))
    frame(card, foil_of(p), 96, 90, ((0, 1.2), (18, 0.5), (34, 0.5)))
    for c in ("tl", "br"):
        cluster(card, ["ph-carnation", "ph-myrtle"], c, 560)
    for c in ("tr", "bl"):
        cluster(card, ["ph-myrtle", "ph-myrtle"], c, 330, 40)
    return card


def moucharabieh(p, i):
    alpha = ImageChops.invert(load("portal/mouch/lattice", "L")).crop((0, 0, 780, round(780 * H / W)))
    # the photo has its own light: compare each point with its surroundings to keep the pattern alone
    alpha = ImageChops.subtract(alpha, blur(alpha, 40), 1, 128).point(lambda v: max(0, min(255, (v - 118) * 12)))
    wood = Image.new("RGB", (W, H), rgb(p["ribbon"]))
    wood.paste(rgb(p["gold"][0]), (0, 0), alpha.resize((W, H), Image.LANCZOS))
    b = 205
    sheet_on(wood, paper(rgb(p["paper"])), (b, b, W - b, H - b))
    frame(wood, foil_of(p), b, lines=((0, 1.4), (30, 0.6)))
    cluster(wood, ["ph-ranunculus", "ph-lisianthus"], "tr", 520)
    cluster(wood, ["ph-ranunculus", "ph-lisianthus"], "bl", 520)
    return wood


def flatlay(name, pieces, y=0.5, tint=(255, 253, 248), box=(190, 200, 1629, 2351), seed=3):
    """The photographed table of the template, a larger sheet of handmade paper, its flowers over the edges."""

    def make(p, i):
        scene = load(f"real/{name}/scene", "RGB")
        scene = scene.resize((W, round(scene.height * W / scene.width)), Image.LANCZOS)
        top = round((scene.height - H) * y)
        card = scene.crop((0, top, W, top + H))
        sheet_on(card, paper(tint), box, 9, seed)
        for args in pieces:
            flower(card, *args)
        return card

    return make


def museum(p, i):
    img = load("real/musee/frame")
    alpha_hole = img.getchannel("A")
    f = Image.alpha_composite(Image.new("RGBA", img.size, (255, 255, 255, 255)), img)
    # The ornate frame alone, without the wall around it
    x0, y0, x1, y1 = 112, 478, 1042, 1690
    crop = f.crop((x0, y0, x1, y1)).resize((W, H), Image.LANCZOS).convert("RGB")
    hole = alpha_hole.crop((x0, y0, x1, y1)).resize((W, H), Image.LANCZOS)
    card = paper((252, 247, 236))
    shade = blur(hole, 30)
    card = Image.composite(card, ImageChops.multiply(card, Image.new("RGB", (W, H), (205, 190, 165))), shade.point(lambda v: 255 - v))
    card.paste(crop, (0, 0), hole)
    return card


def balloons(p, i):
    card = paper(rgb(p["paper"]))
    frame(card, foil_of(p), 100, 60)
    rnd = random.Random(5)
    d = ImageDraw.Draw(card)
    for _ in range(90):
        x, y, r = rnd.randint(130, W - 130), rnd.randint(130, H - 130), rnd.randint(7, 13)
        if 300 < x < W - 300 and y > 1050:
            continue
        d.ellipse((x - r, y - r, x + r, y + r), fill=rgb(rnd.choice(["#F6C9B0", "#BFE3D3", "#D9C8EE", "#F3DDA6"])))
    for side in (-1, 1):
        flower(card, "ph-balloons", 900, W // 2 + side * 560, 640, side * -8, side > 0)
    window(card, load("portal/ballons/view").crop((60, 130, 720, 1080)), (560, 230, 1259, 980), foil_of(p))
    return card


def night_frame(p, i):
    """Sceau de minuit: its navy page in the baroque gold frame."""
    return shorten(load("sealed/minuit/card", "RGB"), 800, 160)


def brocart(p, i):
    """Brocade border, ivory sheet with a gold filet, camellias on two corners, the two swans at the foot."""
    folder = p["brocade"]
    cloth = load(f"{folder}/closed", "RGB")
    # The bands of cloth above and below the cord of the envelope, which comes higher on the sage one
    bands = ((0, 0, 1080, 230), (0, 1665, 1080, 1895)) if i == 2 else ((0, 0, 1080, 300), (0, 1500, 1080, 1800))
    top, bottom = (cloth.crop(b).resize((round(1080 * 300 / (b[3] - b[1])), 300), Image.LANCZOS) for b in bands)
    band = 178
    card = Image.new("RGB", (W, H))
    side = mirror_tile(bottom.rotate(90, expand=True), 300, H)
    card.paste(side, (0, 0))
    card.paste(side.transpose(Image.FLIP_LEFT_RIGHT), (W - 300, 0))
    for strip, y0, tri in (
        (mirror_tile(top, W, 300), 0, [(0, 0), (W, 0), (W - 300, 300), (300, 300)]),
        (mirror_tile(bottom, W, 300), H - 300, [(300, 0), (W - 300, 0), (W, 300), (0, 300)]),
    ):
        mitre = Image.new("L", (W, 300), 0)
        ImageDraw.Draw(mitre).polygon(tri, fill=255)
        card.paste(strip, (0, y0), mitre.filter(ImageFilter.GaussianBlur(6)))
    sheet = paper(IVORY if i == 0 else rgb(p["paper"]))
    # The lake and its swans, faded into the paper like an engraved vignette
    swans = ((190, 985, 890, 1345), (190, 1180, 890, 1580), (195, 1310, 895, 1700))[i]
    vignette(sheet, load(f"{folder}/view", "RGB").crop(swans), 1150, 2045, 52, (0.195, 0.23))
    sheet_on(card, sheet, (band, band, W - band, H - band))
    frame(card, FOIL, band, lines=((0, 1.4), (34, 0.9), (48, 0.45)))
    flower(card, "ph-freesia", 520, 300, 360, 128)
    flower(card, "ph-camellia", 560, 330, 300, 150)
    flower(card, "ph-freesia", 520, W - 300, H - 360, -52)
    flower(card, "ph-camellia", 560, W - 330, H - 300, -30)
    return card


def rivage(folder, y0=690, top=100):
    """The painted coast around its ivory panel."""
    return lambda p, i: shorten(load(f"painted/{folder}/view", "RGB"), y0, 110, top)


def horizon(p, i):
    """Conferences: the colour of the palette, a fine double line and a rising sun of thin rays at the foot."""
    import math

    card = paper(rgb(p["paper"]))
    gold = foil_of(p) if p["tone"] == "light" else FOIL

    def shape(d, fill, w):
        for more, k in ((0, 1.2), (20, 0.5)):
            v = 110 + more
            d.rectangle([a * 2 for a in (v, v, W - v, H - v)], outline=fill, width=max(2, round(w * k)))
        cx, cy = W, (H - 130) * 2
        for n in range(1, 24):
            a = math.pi * n / 24
            d.line((cx - math.cos(a) * 330, cy - math.sin(a) * 330, cx - math.cos(a) * 640, cy - math.sin(a) * 640), fill=fill, width=4)
        for r, lw in ((300, 7), (660, 4), (690, 4)):
            d.arc((cx - r, cy - r, cx + r, cy + r), 180, 360, fill=fill, width=lw)

    gold_line(card, shape, 5, gold)
    return card


def gala(p, i):
    """Gala: art-deco fans in the four corners, as on its doors."""
    import math

    card = paper(rgb(p["paper"]))
    gold = foil_of(p) if p["tone"] == "light" else FOIL

    def shape(d, fill, w):
        m = 210
        x1, y1 = W * 2 - m, H * 2 - m
        for more, k in ((0, 1.4), (34, 0.6)):
            v = m + more
            n = 330 - more
            pts = [(v + n, v), (W * 2 - v - n, v), (W * 2 - v - n, v + n), (W * 2 - v, v + n), (W * 2 - v, H * 2 - v - n)]
            pts += [(W * 2 - v - n, H * 2 - v - n), (W * 2 - v - n, H * 2 - v), (v + n, H * 2 - v), (v + n, H * 2 - v - n)]
            pts += [(v, H * 2 - v - n), (v, v + n), (v + n, v + n), (v + n, v)]
            d.line(pts, fill=fill, width=max(2, round(w * k)))
        for cx, cy, a0 in ((m, m, 0), (x1, m, 90), (x1, y1, 180), (m, y1, 270)):
            for r in (180, 230, 290):
                d.arc((cx - r, cy - r, cx + r, cy + r), a0, a0 + 90, fill=fill, width=5)
            for n in range(0, 7):
                a = math.radians(a0 + n * 15)
                d.line((cx, cy, cx + math.cos(a) * 290, cy + math.sin(a) * 290), fill=fill, width=4)

    gold_line(card, shape, 6, gold)
    return card


def embroidered(p, i):
    """Point de coeur: pale linen, the thin burgundy border, gold sprays in the corners, Sidi Bou Said at the foot."""
    cloth = mirror_tile(load("stitch/linen", "RGB").resize((840, 840), Image.LANCZOS), W, H)
    # paler than on the screen, so that small words read once printed
    card = Image.blend(cloth, Image.new("RGB", (W, H), (255, 250, 240)), 0.42)
    a, cut = 100, 330
    for more, w, tone in ((0, 6, "#7B1C32"), (24, 3, "#B5832F")):
        d, k = ImageDraw.Draw(card), a + more
        for box in ((cut, k, W - cut, k + w), (cut, H - k - w, W - cut, H - k), (k, cut, k + w, H - cut), (W - k - w, cut, W - k, H - cut)):
            d.rectangle(box, fill=rgb(tone))
    sew = lambda name: Image.open(f"design/signature/stitch/{name}.webp").convert("RGBA")
    spray = sew("corner").resize((300, 300), Image.LANCZOS)
    for right in (0, 1):
        for low in (0, 1):
            art = spray.transpose(Image.FLIP_LEFT_RIGHT) if right else spray
            art = art.transpose(Image.FLIP_TOP_BOTTOM) if low else art
            card.paste(art, (W - 60 - 300 if right else 60, H - 60 - 300 if low else 60), art)
    town = sew("village")
    town = town.resize((1400, round(town.height * 1400 / town.width)), Image.LANCZOS)
    card.paste(town, ((W - 1400) // 2, H - 175 - town.height), town)
    return card


def penned(p, i):
    """A la plume: the writing table of the opening, quill laid down by its inkwell, jasmine across from it."""
    card = paper((250, 243, 229))
    frame(card, foil_of(p), lines=((0, 1.0), (22, 0.45)))

    def lay(art, x, y, off, dark):
        mask = Image.new("L", (W, H))
        mask.paste(art.getchannel("A"), (x + off[0], y + off[1]))
        soft = blur(mask, 16).point(lambda v: int(v * dark))
        card.paste(Image.new("RGB", (W, H), (84, 58, 34)), (0, 0), soft)
        card.paste(art, (x, y), art)

    sprig = load("flora/ph-jasmine")
    sprig = sprig.resize((560, round(sprig.height * 560 / sprig.width)), Image.LANCZOS)
    top = sprig.rotate(143, expand=True, resample=Image.BICUBIC)
    lay(top, W - round(top.width * 0.64), -round(top.height * 0.32), (12, 18), 0.34)
    low = sprig.transpose(Image.FLIP_LEFT_RIGHT).rotate(-29, expand=True, resample=Image.BICUBIC)
    lay(low, -round(low.width * 0.44), H - round(low.height * 0.72), (12, 18), 0.34)
    well = load("plume/inkwell")
    card.paste(well, (70, H - 850), well)
    quill = load("plume/quill").rotate(23, expand=True, resample=Image.BICUBIC)
    lay(quill, 640, H - 215 - quill.height, (14, 22), 0.4)
    return card


CARDS = {
    "SG1": floral(["ph-rose-white", "ph-rose-blush"], ("tl", "br"), 560),
    "SG2": floral(["ph-magnolia", "ph-lily"], ("bl", "br"), 560, 40),
    "SG3": floral(["ph-orange", "ph-olive"], ("tl", "tr"), 520),
    "SG4": floral(["ph-peony-tree", "ph-rose-pink"], ("tr", "bl"), 560, 70),
    "SG5": windowed(lambda p, i: door("door/jasmin2", False), ["ph-gardenia", "ph-jasmine"], crop=(0, 380, 780, 1560)),
    "SG8": horizon,
    "SG9": gala,
    "SG10": bordered(["ph-anemone", "ph-eucalyptus"], ("tl", "br")),
    "SG11": bordered(["ph-dahlia", "ph-rose-moss"], ("tr", "bl")),
    "SG12": arched(["ph-rose-red", "ph-rose-pompon"]),
    "SG13": palais,
    "SG14": footed("flora/ph-strip-sbs", 1560, 2010, extra=sidi_bou_extra),
    "SG15": footed("flora/ph-strip-djerba", 1580, 2030, extra=djerba_extra),
    "SG16": sahara,
    "SG17": windowed(lambda p, i: load("portal/dar1/view"), ["ph-pomegranate", "ph-rose-wild-white"], crop=(60, 150, 720, 1300)),
    "SG20": henna,
    "SG22": windowed(lambda p, i: load("ecrin2/hall"), ["ph-peony-white", "ph-rose-wild-white"], "oval", (550, 190, 1269, 1040), crop=(0, 480, 780, 1400), dx=400),
    "SG25": bordered(["ph-rose-blush", "ph-dahlia"], ("tl", "br"), texture=velvet),
    "SG26": museum,
    "SG27": flatlay("marbre", [("ra-cluster", 720, 1500, 330, 0), ("ra-cluster", 720, 320, 2220, 180)]),
    "SG28": flatlay("cote", [("ci-bougain", 900, 170, 480, 0), ("ci-bougain", 760, 1690, 2230, 180)]),
    "SG29": flatlay("porcelaine", [("po-plate", 560, 1600, 2330, 0), ("po-pea", 560, 1610, 330, -20), ("po-delph", 820, 190, 2150, 8)]),
    "SG30": flatlay("boheme", [("bo-dried", 720, 330, 330, 40), ("bo-dried2", 680, 1540, 2230, 200)]),
    "SG31": flatlay("jardin", [("ja-hydra", 620, 270, 2260, 20), ("ja-hydra", 560, 1590, 300, 200)]),
    "SG32": windowed(lambda p, i: door("portal/roses"), ["ph-rose-peach", "ph-sweetpea"], crop=(0, 0, 780, 1480), box=(560, 180, 1259, 1000)),
    "SG33": moucharabieh,
    "SG34": windowed(lambda p, i: load("portal/jardin/view"), ["ph-cosmos", "ph-wisteria"], crop=(0, 0, 780, 1400), box=(560, 180, 1259, 1000)),
    "SG35": balloons,
    "SG36": windowed(lambda p, i: load("portal/bougies/lit"), ["ph-gerbera", "ph-daisy"], "oval", (550, 210, 1270, 1070), 560, 340, 140, 70, (0, 60, 780, 992), IVORY),
    "SG37": windowed(lambda p, i: load("portal/bouteille/view-end"), ["ph-shells"], "oval", (510, 200, 1309, 960), 560, 440, 60, 60, (0, 380, 768, 1150)),
    "SG38": brocart,
    "SG39": rivage("matin"),
    "SG40": rivage("soleil"),
    "SG41": rivage("nuit", 760, 60),
    "SG42": night_frame,
    "SG43": embroidered,
    "SG44": penned,
}


def run(job):
    code, i = job
    CARDS[code](PALETTES[code][i], i).save(f"{OUT}{code}-{i + 1}.webp", quality=84, method=4)
    return f"{code}-{i + 1}"


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    jobs = [(c, i) for c in (sys.argv[1:] or CARDS) for i in range(len(PALETTES[c]))]
    with Pool(4) as pool:
        for done in pool.imap(run, jobs):
            print(done, flush=True)
