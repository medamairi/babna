# Marbre et or (SG27): Canva AI flat-lay photos -> public/signature/real/marbre (scene, bg) and flora/ra-cluster.
# Sources: /tmp/canva/marble_card.png and marble_bg.png (1536 x 2720, exported from Canva).
from PIL import Image, ImageFilter
import numpy as np
from rembg import remove, new_session
c = Image.open('/tmp/canva/marble_card.png').convert('RGB')
c.resize((1152, 2040), Image.LANCZOS).save('public/signature/real/marbre/scene.webp', quality=84, method=6)
b = Image.open('/tmp/canva/marble_bg.png').convert('RGB')
b.resize((768, 1360), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.5)).save('public/signature/real/marbre/bg.webp', quality=78, method=6)
out = remove(b.crop((640, 0, 1536, 1150)), session=new_session('isnet-general-use'))
out = out.crop(out.getbbox()); out.thumbnail((700, 700))
a = np.asarray(out).copy(); a[..., 3] = np.clip((a[..., 3].astype(float) - 110) * 2.2, 0, 255).astype(np.uint8)
Image.fromarray(a).save('public/signature/flora/ra-cluster.webp', quality=86)
