# Builds the Velours (velvet envelope) layers from the two Canva photos.
import cv2, numpy as np
from PIL import Image, ImageFilter, ImageDraw
SRC='/tmp/canva'; OUT='/tmp/vel'
op=np.array(Image.open(f'{SRC}/envelope_open.png').convert('RGB')).astype(np.float32)
H,W=op.shape[:2]
# --- pocket: everything in front of the card (side flaps + bottom flap) ---
pocket_poly=[(200,1050),(586,1540),(940,1534),(1326,1066),(1340,2140),(186,2140)]
m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(pocket_poly,fill=255)
# refine the velvet edge: keep pixels near the polygon that are dark (velvet), drop light (card)
lum=op.mean(axis=2)
mm=np.array(m.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)/255
# zone near the V edges: trust luminance
band=np.array(m.filter(ImageFilter.MaxFilter(31))).astype(np.float32)/255 - np.array(m.filter(ImageFilter.MinFilter(31))).astype(np.float32)/255
velvet=np.clip((105-lum)/35,0,1)
alpha=np.where(band>0, velvet*np.clip(mm*1.0+band*1.0,0,1), mm)
# card region bounding (the light card inside the V must not be pocket)
alpha=np.clip(alpha,0,1)
# the envelope outline: outside the envelope rectangle the pocket is transparent (linen shows from base)
env=Image.new('L',(W,H),0); ImageDraw.Draw(env).polygon([(186,1040),(1340,1040),(1340,2085),(186,2085)],fill=255)
envm=np.array(env).astype(np.float32)/255
# outside the envelope but inside polygon -> use luminance-based velvet only
alpha=np.where(envm>0,alpha,0)
pk=np.dstack([op,alpha*255]).astype(np.uint8)
Image.fromarray(pk,'RGBA').crop((150,1000,1380,2140)).save(f'{OUT}/pocket_full.png')
# --- card: real top edge + synthesized body ---
cx0,cx1,cy0=292,1236,800
# alpha of card top edge from luminance (card light vs dark lining)
card_h=1180
card=np.zeros((card_h,cx1-cx0,4),np.float32)
patch=op[900:1290,470:1060]   # clean paper (inside the V)
blur=cv2.GaussianBlur(patch,(0,0),12)
hp=patch-blur                    # paper grain only, no light falloff
mean=patch.reshape(-1,3).mean(0)
ph,pw=hp.shape[:2]
body=np.zeros((card_h,cx1-cx0,3),np.float32)
# scatter grain tiles with soft overlaps so no seam repeats
acc=np.zeros((card_h,cx1-cx0,1),np.float32)
win=np.outer(np.hanning(ph),np.hanning(pw))[...,None]
for y in range(-ph//2,card_h,ph//2):
    for x in range(-pw//2,cx1-cx0,pw//2):
        t=hp[::(1 if (x//pw+y//ph)%2==0 else -1)]
        y0,x0=max(y,0),max(x,0); y1,x1=min(y+ph,card_h),min(x+pw,cx1-cx0)
        body[y0:y1,x0:x1]+=(t*win)[y0-y:y1-y,x0-x:x1-x]
        acc[y0:y1,x0:x1]+=win[y0-y:y1-y,x0-x:x1-x]
body=body/np.maximum(acc,1e-3)*1.1+mean
# soft light falloff like the photo (brighter top-left)
yy,xx=np.mgrid[0:card_h,0:cx1-cx0]
body*= (1.03-0.06*(yy/card_h)-0.03*(xx/(cx1-cx0)))[...,None]
real=op[cy0:cy0+card_h,cx0:cx1]
reall=real.mean(axis=2)
top_alpha=np.clip((reall-120)/40,0,1)
rows=np.arange(card_h)[:,None]
a=np.where(rows<110, top_alpha, 1.0)
rng=np.random.default_rng(3)
edge=(rng.random(card_h)*3).astype(int)
cols=np.arange(cx1-cx0)[None,:]
a=a*np.clip((cols-edge[:,None])/2,0,1)*np.clip(((cx1-cx0-1-edge[::-1][:,None])-cols)/2,0,1)
# real top strip blends into the synthetic body over rows 80..140
w=np.clip((rows-80)/60,0,1)[...,None]
rgb=real*(1-w)+body*w
# match body brightness to real paper
card=np.dstack([rgb,a*255]).astype(np.uint8)
Image.fromarray(card,'RGBA').save(f'{OUT}/card_full.png')
# --- base: card area replaced by the envelope lining (inside, between the flaps) ---
base=op.copy()
hole=np.zeros((H,W),np.uint8); hole[790:1560,280:1250]=255
# inside lining: velvet texture from the bottom flap, darkened
vel=op[1660:2000,620:940]
vt=np.concatenate([vel,vel[::-1]],0); vt=np.concatenate([vt,vt[:,::-1]],1)
vt=np.tile(vt,(3,3,1))[:800,:1000]*0.62
lin=base.copy(); lin[780:1580,270:1270]=vt[:800,:1000]
# gradient: deeper at the bottom of the pocket
g=np.linspace(1.0,0.55,800)[:,None,None]
lin[780:1580,270:1270]*=g
base=np.where(hole[...,None]>0, lin, base)
# feather into the flap area above the card (keep original above 800)
Image.fromarray(np.clip(base,0,255).astype(np.uint8)).save(f'{OUT}/base_full.png')
# --- closed scene with the seal painted out + seal halves ---
cl=np.array(Image.open(f'{SRC}/envelope_closed.png').convert('RGB'))
sx,sy,sr=786,1406,112
mask=np.zeros(cl.shape[:2],np.uint8); cv2.circle(mask,(sx,sy),sr+10,255,-1)
inp=cv2.inpaint(cv2.cvtColor(cl,cv2.COLOR_RGB2BGR),mask,25,cv2.INPAINT_TELEA)
Image.fromarray(cv2.cvtColor(inp,cv2.COLOR_BGR2RGB)).save(f'{OUT}/closed_noseal_full.png')
Image.fromarray(cl).save(f'{OUT}/closed_full.png')
# seal disc alpha by colour (gold vs velvet) inside the circle
c=cl.astype(np.float32); sat_gold=(c[...,0]-c[...,2])  # gold: R high, B low; velvet: R moderate, all dark
lumc=c.mean(axis=2)
gold=np.clip((lumc-70)/30,0,1)
circ=np.zeros(cl.shape[:2],np.float32); cv2.circle(circ,(sx,sy),sr+8,1,-1)
sa=gold*circ
sa=cv2.GaussianBlur(sa,(3,3),0)
box=(sx-sr-14,sy-sr-14,sx+sr+14,sy+sr+14)
seal=np.dstack([cl,sa*255]).astype(np.uint8)
S=Image.fromarray(seal,'RGBA').crop(box)
S.save(f'{OUT}/seal_full.png')
# two halves along a jagged crack
w,h=S.size
crack=[(w//2+int(rng.integers(-10,10)),y) for y in range(0,h+1,18)]
L=Image.new('L',(w,h),0); ImageDraw.Draw(L).polygon([(0,0)]+crack+[(0,h)],fill=255)
R=Image.new('L',(w,h),0); ImageDraw.Draw(R).polygon([(w,0)]+crack+[(w,h)],fill=255)
sA=np.array(S)
for name,mk in (('seal_l',L),('seal_r',R)):
    arr=sA.copy(); arr[...,3]=(arr[...,3].astype(np.float32)*np.array(mk)/255).astype(np.uint8)
    Image.fromarray(arr,'RGBA').save(f'{OUT}/{name}.png')
print('box',box,'size',S.size)
