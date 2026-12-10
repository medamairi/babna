"""Catalogue thumbnails for the floral Signature templates: their own botanical cut-outs gathered around their wax
seal, on their paper (Dec 8 2026), instead of a screenshot of the verse. Run: python3 scripts/thumbs/floral.py
(reads the styles from /tmp/sg.json, dumped from src/lib/templates/signature.ts: one image per palette)."""
import json
import sys
from PIL import Image

ROOT = "public/signature"
W, H = 780, 1688
SPOTS = [  # (width, x, y, rotation) around the seal, inside the 3:4 crop the catalogue shows (y 194..1234)
    (400, -110, 170, -18), (360, 520, 210, 22), (420, -120, 860, 12), (400, 500, 840, -16), (240, 120, 980, 28), (230, 430, 260, -30),
]


def piece(name, w, rot):
    im = Image.open(f"{ROOT}/flora/{name}.webp").convert("RGBA")
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return im.rotate(rot, Image.BICUBIC, expand=True)


def compose(code, s, idx=1):
    c = Image.new("RGBA", (W, H), s["paper"])
    f = s["flora"]
    names = [p["src"] for p in f["coverLeft"] + f["coverRight"] + f["closing"] + f["heroBottom"]]
    seen = []
    for n in names:
        if n not in seen:
            seen.append(n)
    order = (seen * 3)[: len(SPOTS)]
    for (w, x, y, rot), n in zip(SPOTS, order):
        p = piece(n, w, rot)
        c.alpha_composite(p, (x, y))
    seal = Image.open(f"{ROOT}/seal-{s.get('seal', 'gold')}.webp").convert("RGBA")
    seal = seal.resize((250, round(seal.height * 250 / seal.width)), Image.LANCZOS)
    c.alpha_composite(seal, ((W - seal.width) // 2, 700 - seal.height // 2))
    c.convert("RGB").save(f"public/templates-hq/{code}/palette-{idx}.webp", quality=86)


styles = json.load(open("/tmp/sg.json"))
for code in sys.argv[1:] or ["SG1", "SG2", "SG3", "SG4", "SG5", "SG10", "SG11", "SG12"]:
    compose(code, styles[code])
    # extra palettes (Dec 9): the same bouquet on the variant's paper, with its seal
    for i, v in enumerate(styles[code].get("variants", []), start=2):
        compose(code, {**styles[code], **v["colours"]}, i)
