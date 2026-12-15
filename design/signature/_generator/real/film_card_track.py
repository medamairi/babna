# Tracks the card's gold border in public/signature/fildor/opening.mp4 (frames extracted with ffmpeg to /tmp/ff/f%03d.png)
# and prints [frame, left, top, width, height] in percent for SignatureStyle.filmCard (insets 8% / 7% added in signature.ts).
import numpy as np
from PIL import Image
F=[];T=[];B=[];L=[];R=[]
for f in range(157,200):
    a=np.asarray(Image.open(f'/tmp/ff/f{f:03d}.png').convert('RGB')).astype(int)
    m=(a[...,0]-a[...,2]>45)&(a[...,0]>120)&(a[...,1]-a[...,2]>20)
    H,W=m.shape
    rows=np.where(m.sum(1)>W*0.35)[0]; cols=np.where(m.sum(0)>H*0.25)[0]
    F.append(f); T.append(rows.min()); B.append(rows.max())
    L.append(cols.min() if len(cols)>1 and cols.max()-cols.min()>W*0.3 else np.nan); R.append(cols.max() if len(cols)>1 and cols.max()-cols.min()>W*0.3 else np.nan)
F=np.array(F);T=np.array(T,float);B=np.array(B,float);L=np.array(L,float);R=np.array(R,float)
ok=~np.isnan(L)
asp=np.median((R[ok]-L[ok])/(B[ok]-T[ok])); cx=np.median((R[ok]+L[ok])/2)
print('aspect',asp,'cx',cx, 'okframes',F[ok].min(),F[ok].max())
# smooth with poly fit
pt=np.polyfit(F,T,4); pb=np.polyfit(F,B,4)
rows=[]
for f in range(150,200,2):
    t=np.polyval(pt,f); b=np.polyval(pb,f); h=b-t; w=h*asp
    rows.append((f, round((cx-w/2)/W*100,2), round(t/H*100,2), round(w/W*100,2), round(h/H*100,2)))
for f in [157,170,185,199]:
    i=list(F).index(f); print(f,T[i],B[i],np.polyval(pt,f),np.polyval(pb,f))
print(rows)
