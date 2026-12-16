from PIL import Image
import os
V='/tmp/vel'; D='/home/user/babna/public/signature/real/velours'; F='/home/user/babna/public/signature/flora'
k=0.75
def sc(im): return im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
sc(Image.open(f'{V}/closed_noseal_full.png').convert('RGB')).save(f'{D}/closed.webp',quality=82)
sc(Image.open('/tmp/canva/envelope_open.png').convert('RGB')).save(f'{D}/open.webp',quality=82)
for n in ['seal_l','seal_r','card_full','pocket_full']:
    sc(Image.open(f'{V}/{n}.png')).save(f'{D}/{n.replace("_full","").replace("_","-")}.webp',quality=84)
bg=Image.open(f'{V}/bg_blur.png').convert('RGB'); bg.resize((540,956),Image.LANCZOS).save(f'{D}/bg.webp',quality=70)
Image.open(f'{V}/paper_tile.png').convert('RGB').resize((760,380),Image.LANCZOS).save(f'{D}/paper.webp',quality=80)
for e in ['top','bottom','left','right']:
    Image.open(f'{V}/edge_{e}.png').save(f'{D}/edge-{e}.png',optimize=True)
pe=Image.open(f'{V}/peonies_cut.png')
bb=pe.getbbox(); pe=pe.crop(bb); pe.thumbnail((900,900)); pe.save(f'{F}/pe-bouquet.webp',quality=84)
src=Image.open(f'{V}/peonies_cut.png')
src.crop((420,230,1000,820)).resize((440,447)).save(f'{F}/pe-blush.webp',quality=84)
src.crop((980,380,1580,960)).resize((440,425)).save(f'{F}/pe-wine.webp',quality=84)
for f in os.listdir(D): print(f, os.path.getsize(f'{D}/{f}')//1024,'KB')
