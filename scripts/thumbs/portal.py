"""Catalogue thumbnails for the portal templates (SG14-SG17): the closed themed door.

Composites the view, both leaves and the facade from public/signature/portal/<theme>/
into public/templates-hq/<code>/palette-1.webp (780x1688).
Run from the repo root: python3 scripts/thumbs/portal.py
"""
from PIL import Image

THEMES = {"SG14": "sbs", "SG15": "dje", "SG16": "sah", "SG17": "dar"}

for code, theme in THEMES.items():
    d = f"public/signature/portal/{theme}"
    facade = Image.open(f"{d}/facade.webp").convert("RGBA")
    out = Image.new("RGBA", facade.size, (243, 241, 236, 255))
    out.alpha_composite(Image.open(f"{d}/view.webp").convert("RGBA").resize(facade.size))
    for leaf in ("door-l", "door-r"):
        out.alpha_composite(Image.open(f"{d}/{leaf}.webp").convert("RGBA").resize(facade.size))
    out.alpha_composite(facade)
    out.convert("RGB").resize((780, 1688), Image.LANCZOS).save(f"public/templates-hq/{code}/palette-1.webp", quality=82)
    print(code, theme)
