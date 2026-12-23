"""Paper of the printable gift cards (Dec 23 2026, Mohamed: "related to the template, printable, like a traditional
one"): A5 at 300 dpi plus 3 mm of bleed on each side = 1819 x 2551 px, made from each template's own artwork. The
words are drawn on top by src/lib/cards/art-draw.ts.
Run from the repo root: python3 design/signature/_generator/card/paper_cards.py [brocart rivage-matin bougies]"""
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H = 1819, 2551
SG = "public/signature/"
OUT = SG + "card/"


def load(path, mode="RGBA"):
    return Image.open(SG + path + ".webp").convert(mode)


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
    grain = mirror_tile(load("real/velours/paper", "RGB"), W, H)
    return ImageChops.multiply(grain, Image.new("RGB", (W, H), tint))


def flower(card, name, height, x, y, angle, flip=False):
    """A flower of the template with a soft contact shadow, centred on x, y."""
    f = load("flora/" + name)
    if flip:
        f = f.transpose(Image.FLIP_LEFT_RIGHT)
    f = f.resize((round(f.width * height / f.height), height), Image.LANCZOS).rotate(angle, Image.BICUBIC, expand=True)
    at = (x - f.width // 2, y - f.height // 2)
    shade = Image.new("L", (W, H), 0)
    shade.paste(f.getchannel("A").point(lambda a: a * 0.32), (at[0] + 8, at[1] + 14))
    card.paste((60, 40, 30), (0, 0), shade.filter(ImageFilter.GaussianBlur(12)))
    card.paste(f, at, f)


GOLD = ("#8A6432", "#D9B871", "#F4DFA6", "#C79C55")


def gold_line(card, draw_shape, width):
    """Strokes a shape in gold foil: `draw_shape(draw, fill, width)` on a mask, a slanted gradient through it."""
    mask = Image.new("L", (W * 2, H * 2), 0)
    draw_shape(ImageDraw.Draw(mask), 255, width * 2)
    mask = mask.resize((W, H), Image.LANCZOS)
    foil = Image.new("RGB", (len(GOLD) * 2 + 1, 1))
    for i in range(foil.width):
        foil.putpixel((i, 0), tuple(int(GOLD[i % len(GOLD)][k : k + 2], 16) for k in (1, 3, 5)))
    foil = foil.resize((W * 2, H), Image.BICUBIC).transform((W, H), Image.AFFINE, (1, 0.25, 0, 0, 1, 0))
    card.paste(foil, (0, 0), mask)


def brocart(folder="bordeaux", tint=(255, 250, 240)):
    """Burgundy brocade border, ivory sheet with a gold filet, camellias on two corners, the two swans at the foot."""
    cloth = load(f"brocade/{folder}/closed", "RGB")
    top, bottom = cloth.crop((0, 0, 1080, 300)), cloth.crop((0, 1500, 1080, 1800))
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

    # The sheet lies on the cloth
    box = (band, band, W - band, H - band)
    shade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shade).rectangle((box[0] + 2, box[1] + 8, box[2] + 2, box[3] + 12), fill=170)
    card.paste((20, 4, 8), (0, 0), shade.filter(ImageFilter.GaussianBlur(14)))
    sheet = paper(tint)

    # The lake and its swans, faded into the paper like an engraved vignette
    view = load(f"brocade/{folder}/view", "RGB").crop((190, 985, 890, 1345))
    vw, vh = 1150, round(360 * 1150 / 700)
    view = view.resize((vw, vh), Image.LANCZOS)
    fade = Image.new("L", (vw, vh), 0)
    ImageDraw.Draw(fade).ellipse((225, 140, vw - 225, vh - 120), fill=255)
    fade = fade.filter(ImageFilter.GaussianBlur(52))
    sheet.paste(view, ((W - vw) // 2, 1750), fade)
    card.paste(sheet.crop(box), box[:2])

    def frame(d, fill, w):
        for inset, k in ((band, 1.4), (band + 34, 0.9), (band + 48, 0.45)):
            d.rectangle([v * 2 for v in (inset, inset, W - inset, H - inset)], outline=fill, width=max(2, round(w * k)))

    gold_line(card, frame, 5)
    flower(card, "ph-freesia", 520, 300, 360, 128)
    flower(card, "ph-camellia", 560, 330, 300, 150)
    flower(card, "ph-freesia", 520, W - 300, H - 360, -52)
    flower(card, "ph-camellia", 560, W - 330, H - 300, -30)
    return card


def rivage(folder="matin"):
    """The painted coast around its ivory panel, recomposed from 9:16 to A5: less sky, and the rocks and waves
    shortened under a long cross-fade."""
    src = load(f"painted/{folder}/view", "RGB")
    sky, y0, soft = 100, 690, 110
    cut = 1920 - sky - round(H * 1080 / W)
    upper = src.crop((0, sky, 1080, 1920))
    lower = src.crop((0, sky + cut, 1080, 1920))
    h = lower.height
    mask = Image.new("L", (1080, h), 0)
    d = ImageDraw.Draw(mask)
    for y in range(h):
        d.line((0, y, 1080, y), fill=max(0, min(255, round((y - (y0 - sky)) / soft * 255))))
    return Image.composite(lower, upper.crop((0, 0, 1080, h)), mask).resize((W, H), Image.LANCZOS)


def bougies():
    """Cream paper in a double gold frame, the template's cake in an oval medallion, gerberas and daisies."""
    card = paper((255, 249, 241))
    ox, oy, ow, oh = W // 2, 640, 720, 860

    def frame(d, fill, w):
        for inset, k in ((100, 1.2), (122, 0.5)):
            d.rounded_rectangle([v * 2 for v in (inset, inset, W - inset, H - inset)], 60, outline=fill, width=max(2, round(w * k)))

    gold_line(card, frame, 5)
    flower(card, "ph-daisy", 560, ox - 330, oy + 110, 58)
    flower(card, "ph-gerbera", 560, ox - 330, oy + 215, 82, True)
    flower(card, "ph-daisy", 560, ox + 330, oy + 110, -58)
    flower(card, "ph-gerbera", 560, ox + 330, oy + 215, -82)
    cake = load("portal/bougies/lit", "RGB").crop((0, 60, 780, 60 + 932)).resize((ow, oh), Image.LANCZOS)
    oval = Image.new("L", (ow * 2, oh * 2), 0)
    ImageDraw.Draw(oval).ellipse((0, 0, ow * 2 - 1, oh * 2 - 1), fill=255)
    card.paste(cake, (ox - ow // 2, oy - oh // 2), oval.resize((ow, oh), Image.LANCZOS))

    def ring(d, fill, w):
        for grow, k in ((4, 2.2), (24, 0.6)):
            a, b = ow // 2 + grow, oh // 2 + grow
            d.ellipse([v * 2 for v in (ox - a, oy - b, ox + a, oy + b)], outline=fill, width=max(2, round(w * k)))

    gold_line(card, ring, 6)
    return card


CARDS = {"brocart-bordeaux": brocart, "rivage-matin": rivage, "bougies": bougies}
if __name__ == "__main__":
    for name in sys.argv[1:] or CARDS:
        CARDS[name]().save(f"{OUT}{name}.webp", quality=88)
        print(name)
