import numpy as np, cv2
from PIL import Image, ImageFilter
from rembg import remove, new_session
OUT='/tmp/vel'
sess=new_session('isnet-general-use')
pe=Image.open('/tmp/canva/peonies.png').convert('RGB')
cut=remove(pe,session=sess)
cut.save(f'{OUT}/peonies_cut.png')
op=Image.open('/tmp/canva/envelope_open.png').convert('RGB')
tl=op.crop((0,0,980,1100)); remove(tl,session=sess).save(f'{OUT}/open_tl_cut.png')
br=op.crop((620,1460,1536,2720)); remove(br,session=sess).save(f'{OUT}/open_br_cut.png')
# paper tile from the closed photo
cl=np.array(Image.open('/tmp/canva/envelope_closed.png').convert('RGB')).astype(np.float32)
p=cl[1800:2180,120:880]
hp=p-cv2.GaussianBlur(p,(0,0),18)
mean=p.reshape(-1,3).mean(0)
t=np.concatenate([hp,hp[:,::-1]],1); t=np.concatenate([t,t[::-1]],0)
paper=np.clip(t*1.15+mean+np.array([6,5,3]),0,255).astype(np.uint8)
Image.fromarray(paper).save(f'{OUT}/paper_tile.png')
print('paper mean',mean)
# linen background: blurred, lightened open scene
bg=op.filter(ImageFilter.GaussianBlur(28))
bga=np.array(bg).astype(np.float32); bga=bga*0.55+np.array([236,229,218])*0.45
Image.fromarray(bga.astype(np.uint8)).save(f'{OUT}/bg_blur.png')
# deckle edge masks
rng=np.random.default_rng(7)
def fbm(n,oct=5):
    s=np.zeros(n)
    for o in range(oct):
        k=2**o*6; pts=rng.random(k+2); x=np.linspace(0,k,n); s+=np.interp(x,np.arange(k+2),pts)/(1.7**o)
    return (s-s.min())/(s.max()-s.min())
L=2048; D=28
prof=fbm(L)*14+4   # edge depth in px
yy=np.arange(D)[:,None]
alpha=np.clip((yy-prof[None,:])/2.5+0.5,0,1)
fib=rng.random((D,L))<0.08
alpha=np.where((np.abs(yy-prof[None,:])<3)&fib,0.6,alpha)
top=(alpha*255).astype(np.uint8)
Image.fromarray(top,'L').save(f'{OUT}/edge_top.png')
Image.fromarray(top[::-1],'L').save(f'{OUT}/edge_bottom.png')
Image.fromarray(np.ascontiguousarray(top.T),'L').save(f'{OUT}/edge_left.png')
Image.fromarray(np.ascontiguousarray(top.T[:,::-1]),'L').save(f'{OUT}/edge_right.png')
