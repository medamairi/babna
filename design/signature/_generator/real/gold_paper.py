# Gold paper tiles for the realism sheets (Fil d'or, Dec 15 2026: Mohamed chose 'Or champagne'). Writes to /tmp/gold; champagne.webp is public/signature/real/paper/gold-champagne.webp.
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(3)
W,H=760,380
def tile_noise(scale):
    n=rng.standard_normal((H//scale+2,W//scale+2))
    im=Image.fromarray(((n-n.min())/(n.max()-n.min())*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)
    return np.asarray(im).astype(float)/255
def make(name, base, hi, lo, sparkle, fleck=None):
    fib=0.55*tile_noise(2)+0.3*tile_noise(6)+0.15*tile_noise(24)
    t=(fib-fib.mean())*1.6
    base=np.array(base,float); hi=np.array(hi,float); lo=np.array(lo,float)
    img=base[None,None,:]+np.where(t[...,None]>0, t[...,None]*(hi-base), -t[...,None]*(lo-base))
    # sparkles
    sp=rng.random((H,W))<sparkle
    img[sp]=img[sp]*0.4+np.array([255,247,220])*0.6
    if fleck is not None:
        f=rng.random((H,W))<fleck[0]
        m=Image.fromarray((f*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
        m=np.asarray(m)/255.0
        img=img*(1-m[...,None])+np.array(fleck[1])[None,None,:]*m[...,None]
    Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(f'/tmp/gold/{name}.webp',quality=88)
make('champagne',(233,216,170),(247,236,204),(205,182,128),0.004)
make('ordoux',(214,184,112),(236,214,150),(170,136,70),0.006)
make('ivoire',(244,237,222),(251,247,238),(226,214,190),0.0,(0.0009,(196,154,62)))
print('ok')
