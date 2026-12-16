# Photo-real flowers for the older Signature templates (Dec 16 2026, Mohamed: "enhance the other templates with
# Canva"): Canva AI studio photos of the same flowers the watercolour plates showed, cut out with rembg BiRefNet.
# One cut per process (BiRefNet runs out of memory otherwise):
#   /tmp/rbenv/bin/python design/signature/_generator/real/photo_flora.py /tmp/pf/rose-white.png ph-rose-white
# -> public/signature/flora/<name>.webp, trimmed, 720 px tall like the watercolour plates.
import sys
from PIL import Image
from rembg import remove, new_session

src, name = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
cut = remove(im, session=new_session("birefnet-general"))
a = cut.getchannel("A").point(lambda v: 0 if v < 10 else v)
cut.putalpha(a)
cut = cut.crop(a.getbbox())
h = 720
cut = cut.resize((round(cut.width * h / cut.height), h), Image.LANCZOS)
cut.save(f"public/signature/flora/{name}.webp", quality=88, method=6)
print(name, cut.size)
