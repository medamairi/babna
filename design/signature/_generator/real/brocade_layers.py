# Brocart d'or (SG38, Dec 19 2026, after Webgency's reel): a full-screen embroidered envelope whose four flaps fold out.
# Input: a Canva AI photo of the closed envelope (1080 x 1920, seen straight on, seal in the middle) and the arch scene.
# The photo's own wax seal (with random letters) is painted out, the couple's seal is drawn by the page over it.
# Each flap is cut along the photographed seams (points measured on each photo) into a full-frame transparent webp:
#   python3 design/signature/_generator/real/brocade_layers.py ivory /tmp/wgc/p1.png /tmp/wgc/p2.png
# -> public/signature/brocade/<name>/{flap-t,flap-b,flap-l,flap-r,closed,view}.webp
import sys, os
from PIL import Image, ImageDraw, ImageFilter

# centre of the seal, seal radius to paint out, and where the four seams meet the side edges (y at x=0 / x=1080):
# [top-left, top-right, bottom-left, bottom-right]
SEAMS = {
    "ivory": ((540, 945), 178, (505, 515, 1375, 1345)),
    "sage": ((540, 952), 180, (240, 250, 1620, 1630)),
    "bordeaux": ((540, 935), 182, (335, 325, 1475, 1465)),
}

name, env_src, view_src = sys.argv[1:4]
(cx, cy), r, (ytl, ytr, ybl, ybr) = SEAMS[name]
out = f"public/signature/brocade/{name}"
os.makedirs(out, exist_ok=True)

env = Image.open(env_src).convert("RGB").resize((1080, 1920))
W, H = env.size
# soft disc over the photo's seal
disc = Image.new("L", (W, H), 0)
ImageDraw.Draw(disc).ellipse((cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6), fill=255)
disc = disc.filter(ImageFilter.GaussianBlur(14))


def patched(dx: int, dy: int) -> Image.Image:
    """The photo with its seal replaced by the fabric just beyond it on this flap's side (shifted copy)."""
    shifted = Image.new("RGB", (W, H))
    shifted.paste(env, (dx, dy))
    return Image.composite(shifted, env, disc)


# the box each flap is cut to, in pixels of the 1080x1920 frame (left, top, right, bottom)
CROP = {"l": (0, 0, 544, 1920), "r": (536, 0, 1080, 1920), "t": (0, 0, 1080, 960), "b": (0, 928, 1080, 1920)}

# where each flap borrows its fabric from to cover the seal: from further out on the same flap
SHIFT = {"t": (0, 2 * r + 40), "b": (0, -2 * r - 40), "l": (r + 70, 0), "r": (-r - 70, 0)}

polys = {
    "t": [(0, 0), (W, 0), (W, ytr), (cx, cy), (0, ytl)],
    "b": [(0, H), (W, H), (W, ybr), (cx, cy), (0, ybl)],
    "l": [(0, ytl), (cx, cy), (0, ybl)],
    "r": [(W, ytr), (cx, cy), (W, ybr)],
}
for k, p in polys.items():
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon(p, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(0.8))
    layer = patched(*SHIFT[k])
    layer.putalpha(m)
    # cropped to the same box on every palette (CROP, also in BrocadeGate's CSS): a full-frame layer per flap was
    # too much memory for iPhone Safari (crash, Dec 19)
    layer.crop(CROP[k]).save(f"{out}/flap-{k}.webp", quality=84, method=6)
    print(k, m.getbbox())

# the closed envelope as one still (first paint before the flaps load), and the scene
env.save(f"{out}/closed.webp", quality=80, method=6)
Image.open(view_src).convert("RGB").resize((1080, 1920)).save(f"{out}/view.webp", quality=80, method=6)
print("done", out)
