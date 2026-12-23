# lee precios publicados hoy en buscadores de sodimac.cl y easy.cl
import sys,re,json,subprocess,urllib.parse,html
UA='Mozilla/5.0'
def get(u): return subprocess.run(['curl','-sL','-m','40','-A',UA,u],capture_output=True).stdout.decode('utf8','ignore')
def sod(q):
    t=get('https://www.sodimac.cl/sodimac-cl/search?Ntt='+urllib.parse.quote(q))
    m=re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>',t,re.S); out=[]
    if not m: return out
    d=json.loads(m.group(1)); r=d.get('props',{}).get('pageProps',{}).get('searchProps',{}).get('searchData',{}).get('results') or []
    for p in r:
        pr=[(x.get('type') or x.get('priceType'),(x.get('price') or [''])[0]) for x in p.get('prices',[])]
        out.append((p.get('displayName'),p.get('brand'),pr[:2],p.get('url','').split('?')[0]))
    return out
def easy(q):
    t=get('https://www.easy.cl/search/'+urllib.parse.quote(q)); out=[]
    for m in re.findall(r'ld\+json">(.*?)</script>',t,re.S):
        try: j=json.loads(html.unescape(m))
        except Exception: continue
        def walk(o):
            if isinstance(o,dict):
                if o.get('@type')=='Product':
                    of=o.get('offers') or {}; of=of[0] if isinstance(of,list) and of else of
                    out.append((o.get('name'),(o.get('brand') or {}).get('name') if isinstance(o.get('brand'),dict) else o.get('brand'),of.get('price') if isinstance(of,dict) else None,o.get('url') or (of.get('url') if isinstance(of,dict) else '')))
                for v in o.values(): walk(v)
            elif isinstance(o,list):
                for v in o: walk(v)
        walk(j)
    return out
if __name__=='__main__':
    for q in sys.argv[1:]:
        print('#### ',q)
        for f,n in((sod,'S'),(easy,'E')):
            try: r=f(q)
            except Exception as e: r=[('ERR '+str(e),)]
            for x in r[:14]: print(n,*[str(y)[:110] for y in x],sep=' | ')
