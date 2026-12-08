# Opaque version of a colour-to-alpha cut-out, for dark papers: white petals become solid.
# Holes inside the plant outline are filled when they carry shading (petals), kept empty when bare paper.
import sys,cv2,numpy as np
from scipy import ndimage as ndi
src,dst=sys.argv[1],sys.argv[2]
tex=float(sys.argv[3]) if len(sys.argv)>3 else 0.012
im=cv2.imread(src,cv2.IMREAD_UNCHANGED).astype(np.float32)/255
col,a=im[...,:3],im[...,3]
comp=col*a[...,None]+(1-a[...,None])            # the plate as printed, paper = 1
ink=1-comp.min(2)
line=(cv2.GaussianBlur(a,(0,0),1.0)>0.10).astype(np.uint8)
line=cv2.morphologyEx(line,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
K=int(sys.argv[4]) if len(sys.argv)>4 else 21
wide=cv2.morphologyEx(line,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(K,K)))
filled=ndi.binary_fill_holes(wide)
holes=filled&~line.astype(bool)
hl,hn=ndi.label(holes)
solid=line.astype(bool).copy()
if hn:
    core=cv2.erode(holes.astype(np.uint8),np.ones((7,7),np.uint8)).astype(bool)
    m=ndi.mean(ink*core,hl,range(1,hn+1))/np.maximum(ndi.mean(core.astype(np.float32),hl,range(1,hn+1)),1e-3)
    ar=ndi.sum(np.ones_like(ink),hl,range(1,hn+1))
    hsv=cv2.cvtColor((np.clip(comp,0,1)*255).astype(np.uint8),cv2.COLOR_BGR2HSV)
    green=((hsv[...,0]>22)&(hsv[...,0]<112)&(hsv[...,1]>30)&(hsv[...,2]<235)).astype(np.float32)
    ringmask=(cv2.dilate(holes.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)&~holes)
    rl=hl.copy(); 
    # label ring pixels by nearest hole label
    dl=ndi.grey_dilation(hl,size=(9,9)); rl=np.where(ringmask,dl,0)
    gf=ndi.mean(green,rl,range(1,hn+1))
    for i,(mi,ai,g) in enumerate(zip(m,ar,gf),1):
        if mi>tex or ai<25 or g<float(sys.argv[5] if len(sys.argv)>5 else 0.3): solid|=(hl==i)
alpha=cv2.GaussianBlur(solid.astype(np.float32),(0,0),0.9)
alpha=np.maximum(alpha,a)
# halo: bright paper pixels on the outer rim fade out
dist=cv2.distanceTransform((alpha>0.5).astype(np.uint8),cv2.DIST_L2,3)
rim=np.clip(1-dist/3.5,0,1)
paperness=np.clip((comp.min(2)-0.82)/0.14,0,1)
alpha=alpha*(1-rim*paperness)
# petals: lift the paper tone a touch so whites read as porcelain, not cream
out=np.dstack([np.clip(comp*1.0,0,1),alpha])
cv2.imwrite(dst,(out*255).astype(np.uint8)); print(dst, hn)
