import sys,re,json,html
from precios import get
for u in sys.argv[1:]:
    t=get(u)
    for m in re.findall(r'ld\+json">(.*?)</script>',t,re.S):
        try: j=json.loads(html.unescape(m))
        except Exception: continue
        for p in j.get('@graph',[j]):
            if p.get('@type')=='Product':
                o=p.get('offers',{}); print('\n##',p['name'],o.get('price'),o.get('priceValidUntil'),{k:(p[k].get('value') if isinstance(p[k],dict) else p[k]) for k in('height','width','length','depth','material') if k in p}); print(re.sub(r'\s+',' ',p.get('description',''))[:900]); print([ (a.get('name'),a.get('value')) for a in p.get('additionalProperty',[])][:30])
