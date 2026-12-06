import json,urllib.parse,urllib.request,time
UA='BabnaDesign/1.0 (https://github.com/medamairi/babna)'
def get(url,binary=False,tries=6):
    for i in range(tries):
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60)
            return r.read() if binary else json.load(r)
        except urllib.error.HTTPError as e:
            if e.code==429: time.sleep(15*(i+1)); continue
            raise
    raise RuntimeError('429 forever '+url)
def api(**p):
    return get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({**p,'format':'json'}))
def search(term,n=12):
    d=api(action='query',generator='search',gsrsearch=term+' filetype:bitmap',gsrnamespace=6,gsrlimit=n,prop='imageinfo',iiprop='size|extmetadata|url')
    out=[]
    for p in (d.get('query',{}).get('pages',{}) or {}).values():
        ii=p['imageinfo'][0];m=ii['extmetadata']
        out.append((m.get('LicenseShortName',{}).get('value','?'),ii['width'],ii['height'],p['title']))
    return out
def thumb(title,width=1920):
    d=api(action='query',titles=title,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=width)
    p=next(iter(d['query']['pages'].values()));ii=p['imageinfo'][0]
    u=ii.get('thumburl') or ii['url']
    u=u.split('?')[0].replace('https://thumb.wikimedia.org/','https://upload.wikimedia.org/')
    return u, ii['extmetadata']
