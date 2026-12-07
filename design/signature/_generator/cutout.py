# Flat-field a botanical plate, colour-to-alpha against white, keep the plant, save WebP/PNG with alpha.
import sys,cv2,numpy as np
from scipy import ndimage as ndi
src,dst=sys.argv[1],sys.argv[2]
crop=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [0,0,1,0.86]  # x0,y0,x1,y1 fractions
img=cv2.imread(src).astype(np.float32)/255
h,w=img.shape[:2]
x0,y0,x1,y1=int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)
img=img[y0:y1,x0:x1];h,w=img.shape[:2]
# 1. paper estimate: mode-like colour, mask non-paper, inpaint at low res
small=cv2.resize(img,(w//8,h//8),interpolation=cv2.INTER_AREA)
lum=small.mean(2); paper=np.median(small[lum>np.percentile(lum,60)],0)
d=np.linalg.norm(small-paper,axis=2)
mask=(d>0.06).astype(np.uint8)
mask=cv2.dilate(mask,np.ones((9,9),np.uint8))
bg=cv2.inpaint((small*255).astype(np.uint8),mask,15,cv2.INPAINT_TELEA).astype(np.float32)/255
bg=cv2.GaussianBlur(bg,(0,0),6)
bg=cv2.resize(bg,(w,h),interpolation=cv2.INTER_CUBIC)
flat=np.clip(img/np.maximum(bg,0.2),0,1)
# 2. colour to alpha (white)
mn=flat.min(2)
alpha=np.clip((1-mn)*1.15,0,1)
fl=float(sys.argv[5]) if len(sys.argv)>5 else 0.06
alpha=np.clip((alpha-fl)/(1-fl),0,1) if fl>0.06 else alpha
alpha[alpha<0.06]=0
# 3. keep plant: components of a solid mask
solid=(alpha>0.12).astype(np.uint8)
solid=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
lab,n=ndi.label(solid)
sizes=ndi.sum(solid,lab,range(1,n+1))
keep=np.zeros_like(solid)
if n:
    big=sizes.max()
    for i,s in enumerate(sizes,1):
        if s>big*float(sys.argv[4] if len(sys.argv)>4 else 0.08): keep[lab==i]=1
keep=cv2.dilate(keep,np.ones((7,7),np.uint8)).astype(np.float32)
keep=cv2.GaussianBlur(keep,(0,0),2)
alpha=alpha*keep
a=np.maximum(alpha,1e-4)[...,None]
col=np.clip((flat-(1-a))/a,0,1)
# slight richness boost
hsv=cv2.cvtColor((col*255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
hsv[...,1]=np.clip(hsv[...,1]*1.08,0,255)
col=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)/255
out=np.dstack([col,alpha])
ys,xs=np.where(alpha>0.03)
out=out[max(ys.min()-8,0):ys.max()+8,max(xs.min()-8,0):xs.max()+8]
cv2.imwrite(dst,(out*255).astype(np.uint8))
print(dst,out.shape)
