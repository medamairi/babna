"""Real door photo (Wikimedia Commons, credits in public/signature/CREDITS.md) -> facade / door-l / door-r stills (Babna doorArt). Usage:
photo_door.py src out_dir mode(none|ivory|gold) W H doorW bottomY [splitFrac] [hmin hmax]"""
import sys,os,numpy as np,cv2
src,out,mode=sys.argv[1:4]; W,H,DW,BY=map(int,sys.argv[4:8])
split=float(sys.argv[8]) if len(sys.argv)>8 else 0.5
hmin,hmax=(int(sys.argv[9]),int(sys.argv[10])) if len(sys.argv)>10 else (85,125)
im=cv2.imread(src); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
m=((hsv[...,0]>=hmin)&(hsv[...,0]<=hmax)&(hsv[...,1]>int(os.environ.get('SMIN','70')))&(hsv[...,2]>int(os.environ.get('VMIN','40')))).astype(np.uint8)*255
k=max(5,im.shape[1]//60)|1
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))
n,lab,st,_=cv2.connectedComponentsWithStats(m); big=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==big).astype(np.uint8)*255
# fill holes
ff=m.copy(); h,w=m.shape; msk=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(ff,msk,(0,0),255); m=m|(255-ff)
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))
# straighten sides: per row take the span (fills notches at the edges)
ys=np.where(m.any(1))[0]
for y in ys:
    xs=np.where(m[y])[0]; m[y,xs[0]:xs[-1]+1]=255
x0,y0,bw,bh=cv2.boundingRect(m)
# symmetric, smooth outline: half-width per row = max of both sides (shadows eat one side of the arch)
c=x0+bw*(float(sys.argv[8]) if len(sys.argv)>8 else 0.5)
hw=np.zeros(m.shape[0])
for y in ys:
    xs=np.where(m[y])[0]; hw[y]=max(c-xs[0],xs[-1]+1-c)
hw=np.maximum.accumulate(hw)*(np.arange(len(hw))<=ys[-1]) if False else hw
from scipy.ndimage import median_filter,gaussian_filter1d
hw2=gaussian_filter1d(median_filter(hw,size=k*2+1),k/3)
m[:]=0
for y in ys:
    if hw2[y]>2: m[y,int(round(c-hw2[y])):int(round(c+hw2[y]))]=255
x0,y0,bw,bh=cv2.boundingRect(m)
if mode!='none':
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
    # soft weight: how blue a pixel is (b* negative in LAB), any brightness
    aa,bb=lab[...,1]-128,lab[...,2]-128
    blue=np.clip((np.hypot(aa,bb)-5)/12,0,1)*(bb<4)*(m>0)
    blue=cv2.GaussianBlur(blue,(0,0),1.2)
    L=lab[...,0]; Ld=L[m>0]; lo,hi=np.percentile(Ld,5),np.percentile(Ld,90)
    tL,ta,tb=(226,129,141) if mode=='ivory' else (200,133,165)
    nL=np.clip(tL-(hi-L)*(1.15 if mode=='ivory' else 1.05),0,255)
    new=np.dstack([nL,np.full_like(L,ta),np.full_like(L,tb)])
    # keep dark iron (studs, knockers): only lift pixels that are paint
    w=blue[...,None]
    lab2=lab*(1-w)+new*w
    im=cv2.cvtColor(np.clip(lab2,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
s=DW/bw; im2=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); m2=cv2.resize(m,None,fx=s,fy=s,interpolation=cv2.INTER_LINEAR)
ox=int(round(W/2-(x0+bw*split)*s)); oy=int(round(BY-(y0+bh)*s))
# wall colour = median of a ring around the door
ring=cv2.dilate(m,np.ones((k*6,k*6),np.uint8))&~cv2.dilate(m,np.ones((k*2,k*2),np.uint8))
wall=np.median(im[ring>0],axis=0)
canvas=np.zeros((H,W,3),np.float32)+wall; rng=np.random.default_rng(1)
canvas+=cv2.GaussianBlur(rng.normal(0,6,(H,W)).astype(np.float32),(0,0),3)[...,None]
ph=np.zeros((H,W,3),np.float32); pa=np.zeros((H,W),np.float32); dm=np.zeros((H,W),np.float32)
ih,iw=im2.shape[:2]
sx0,sy0=max(0,-ox),max(0,-oy); dx0,dy0=max(0,ox),max(0,oy); cw,ch=min(iw-sx0,W-dx0),min(ih-sy0,H-dy0)
ph[dy0:dy0+ch,dx0:dx0+cw]=im2[sy0:sy0+ch,sx0:sx0+cw]; dm[dy0:dy0+ch,dx0:dx0+cw]=m2[sy0:sy0+ch,sx0:sx0+cw]/255
pa[dy0:dy0+ch,dx0:dx0+cw]=1
# feather the photo edges that are inside the frame
f=int(float(os.environ.get('FEATHER','0.16'))*W); dist=cv2.distanceTransform((pa>0).astype(np.uint8),cv2.DIST_L2,5)
edge_in=np.ones_like(pa)
if ox>0 or oy>0 or ox+iw<W or oy+ih<H: edge_in=np.clip(dist/f,0,1)
if ox<=0: edge_in[:, :f]=np.maximum(edge_in[:, :f],(pa[:, :f]>0))  # photo touching frame edge: no fade there
if os.environ.get('VIGNETTE'):
    pb=np.pad(pa,1); edge_in=np.clip(cv2.distanceTransform((pb>0).astype(np.uint8),cv2.DIST_L2,5)[1:-1,1:-1]/f,0,1)
alpha=pa*edge_in; alpha=alpha*alpha*(3-2*alpha)
comp=canvas*(1-alpha[...,None])+ph*alpha[...,None]
comp=np.clip(comp,0,255).astype(np.uint8)
os.makedirs(out,exist_ok=True)
def save(name,a):
    rgba=np.dstack([comp,(a*255).astype(np.uint8)]); cv2.imwrite(f'{out}/{name}.png',rgba)
cx=int(round(ox+(x0+bw*split)*s))
left=dm.copy(); left[:,cx:]=0; right=dm.copy(); right[:,:cx]=0
save('facade',(1-dm)*(alpha if os.environ.get('VIGNETTE') else 1)); save('door-l',left); save('door-r',right)
dx,dy,dw,dh=ox+x0*s,oy+y0*s,bw*s,bh*s
print(f'doorBox x {dx/W*100:.2f}% y {dy/H*100:.2f}% w {dw/W*100:.2f}% h {dh/H*100:.2f}%  split px {cx}  photo {ox},{oy},{iw}x{ih}')
