import sys,time,json,os,hashlib,urllib.parse;sys.path.insert(0,'/tmp/bot');from lib import get
out='/tmp/bot/raw';os.makedirs(out,exist_ok=True)
def turl(title,w=1280):
    fn=title[5:].replace(' ','_');h=hashlib.md5(fn.encode()).hexdigest();q=urllib.parse.quote(fn)
    if fn.lower().endswith(('.tif','.tiff')): t=f'lossy-page1-{w}px-{q}.jpg'
    elif fn.lower().endswith('.png'): t=f'{w}px-{q}'
    else: t=f'{w}px-{q}'
    return f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{t}'
for name,title in json.loads(open(sys.argv[1]).read()).items():
    if os.path.exists(f'{out}/{name}.jpg'): continue
    try:
        b=get(turl(title),binary=True); open(f'{out}/{name}.jpg','wb').write(b); print('OK',name,len(b))
    except Exception as e: print('ERR',name,e)
    time.sleep(2)
