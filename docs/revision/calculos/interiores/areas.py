from medir import M,R,F
A=M['alturas'];T=lambda y:A['techoAlto']-A['pendiente']*y-A['espesorTecho']
tot=0;cie=0
van={}
for w in M['muros']:
    for v in w['vanos']:
        van.setdefault(v.get('recinto'),0); van[v['recinto']]+=(v['a']-v['de'])*((v['dintel']+v.get('dintelA',v['dintel']))/2-v.get('ante',0))
VA=sum(van.values())
W={}
for r in M['recintos']:
    s=0
    if r['id']=='comun':
        seg=[(16.66,1.42,16.66,5.3),(16.66,.1,21.94,.1),(21.94,.1,21.94,3.54),(21.94,3.66,24.9,3.66),(24.9,3.66,24.9,10.1),(18.5,10.1,24.9,10.1),(18.5,5.3,18.5,10.1),(16.66,5.3,18.5,5.3)]
        for a,b,c,d in seg: s+=(abs(c-a)+abs(d-b))*(T(b)+T(d))/2
        per=sum(abs(c-a)+abs(d-b) for a,b,c,d in seg)
    else:
        a,b,c,d=r['rects'][0]; per=2*(c-a+d-b); h=(T(b)+T(d))/2 if r['id']=='dorm-1' else A['cielo']; s=per*h
    W[r['id']]=(s,per); tot+=s
ar=lambda i:sum((q[2]-q[0])*(q[3]-q[1]) for q in R[i])
# vanos: exteriores se descuentan 1 vez, interiores 2
ve=sum((v['a']-v['de'])*((v['dintel']+v.get('dintelA',v['dintel']))/2-v.get('ante',0)) for w in M['muros'] if w.get('ext') for v in w['vanos']); vi=VA-ve
print('muros por dentro bruto',F(tot),'vanos ext',F(ve),'int x2',F(2*vi),'neto a pintar o revestir',F(tot-ve-2*vi))
print('cielo plano',F(sum(ar(i) for i in R if i not in('comun','dorm-1'))),'cielo inclinado a la vista',F(ar('comun')+ar('dorm-1')))
hum=ar('bano-suite')+ar('bano-2')+ar('logia'); print('piso humedo',F(hum),'piso seco',F(177.13-hum))
print('guardapolvo ml seco',F(sum(p for i,(s,p) in W.items() if i not in('bano-suite','bano-2','logia'))-(7*2*.95-0)))
