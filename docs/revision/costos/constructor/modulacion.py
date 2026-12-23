"""Despiece de los muros exteriores en paneles SIP 1,22x2,44 (o 1,22x3,00) y cálculo de pérdida. Solo lectura del modelo."""
import json, random, math, copy, sys
M=json.load(open(__file__.rsplit('/',1)[0]+'/../../../../modelo/v23.json')); A=M['alturas']
W,K=1.22,0.005
def T(y,A=A): return A['techoAlto']-A['pendiente']*y-A['espesorTecho']      # cara inferior del techo
def muros(M=M,A=A):
    out=[]
    for w in M['muros']:
        if not w.get('ext'): continue
        h=w['de'][1]==w['a'][1]; i=0 if h else 1
        a,b=w['de'][i],w['a'][i]
        top=(lambda s,y=w['de'][1]:T(y,A)) if h else (lambda s:T(s,A))
        out.append(dict(id=w['id'],a=a,b=b,top=top,vanos=[(v['de'],v['a'],v.get('ante',0),v['dintel'],v.get('dintelA',v['dintel'])) for v in w['vanos']]))
    return out
def corta(L,m):   # tramo L en anchos de panel m, el resto al final
    n=int(L/m+1e-6); r=L-n*m; return [m]*n+([r] if r>0.02 else [])
def piezas(ws,H=2.44):
    P=[];net=0;brut=0
    for w in ws:
        xs=sorted({w['a'],w['b'],*[v[0] for v in w['vanos']],*[v[1] for v in w['vanos']]})
        for x0,x1 in zip(xs,xs[1:]):
            mid=(x0+x1)/2; vs=sorted([v for v in w['vanos'] if v[0]<=mid<=v[1]],key=lambda v:v[2])
            hm=max(w['top'](x0),w['top'](x1)); area=(w['top'](x0)+w['top'](x1))/2*(x1-x0); brut+=area
            if not vs:
                net+=area; s=x0
                for c in corta(x1-x0,W):
                    h=max(w['top'](s),w['top'](s+c)); s+=c; z=h
                    while z>0.02:
                        t=min(z,H); P.append((c,t,'V')); z-=t
            else:
                base=0
                for v in vs+[None]:
                    hi=v[2] if v else hm
                    if v: net+=(x1-x0)*max(0,v[2]-base)
                    else: net+=area-(x1-x0)*base
                    if hi-base>0.02:
                        for c in corta(x1-x0,H):
                            r=hi-base
                            for hh in corta(r,W): P.append((c,hh,'L'))
                    if v: base=(v[3]+v[4])/2
    return P,net,brut
def empaca(P,H=2.44,it=400,seed=1):
    rnd=random.Random(seed); best=None
    for k in range(it):
        O=sorted(P,key=lambda p:-(max(p[0],p[1])*(1+0.25*rnd.random()*(k>0))+0.3*min(p[0],p[1]))) if k%2==0 else sorted(P,key=lambda p:-(p[0]*p[1])*(1+0.3*rnd.random()*(k>1)))
        libres=[];n=0
        for a,b,o in O:
            # orientaciones: panel ancho W (x) alto H (y)
            ops=[(a,b)] if o=='V' and b>1.22 else [(a,b),(b,a)]
            c=None
            for i,(fw,fh) in enumerate(libres):
                for (pw,ph) in ops:
                    if pw<=fw+1e-6 and ph<=fh+1e-6:
                        s=min(fw-pw,fh-ph)
                        if c is None or s<c[0]: c=(s,i,pw,ph)
            if c is None:
                n+=1; libres.append((W,H)); i=len(libres)-1
                ok=[q for q in ops if q[0]<=W+1e-6 and q[1]<=H+1e-6]; pw,ph=min(ok,key=lambda q:(W-q[0]))
            else: _,i,pw,ph=c
            fw,fh=libres.pop(i)
            r1,r2=(fw-pw-K),(fh-ph-K)
            if fw*max(r2,0)>max(r1,0)*fh: new=[(fw,r2),(r1,ph)]
            else: new=[(r1,fh),(pw,r2)]
            libres+=[q for q in new if q[0]>0.04 and q[1]>0.04]
        if best is None or n<best: best=n
    return best
def rep(nom,ws,H=2.44,it=400):
    P,net,brut=piezas(ws,H); n=empaca(P,H,it); c=n*W*H
    # "a ojo": columna completa por panel, los vanos se recortan y se botan, techo cortado de panel nuevo cada 1,22 (sin reutilizar)
    print(f'{nom:52s} neto {net:6.1f}  bruto {brut:6.1f}  paneles {n:4d}  comprado {c:6.1f}  se bota {100*(c-net)/c:4.1f}%  (merma sobre neto {100*(c-net)/net:4.1f}%)  piezas {len(P)}')
    return n,net,c
if __name__=='__main__':
    ws=muros(); rep('ACTUAL, plan de corte',ws)
    tot=0
    for w in ws: n,net,c=rep('  muro '+w['id'],[w],it=150); tot+=n
    print('suma muro por muro',tot)
    # a ojo: paneles por columna completa (incluye vanos)
    n=0
    for w in ws:
        s=w['a']
        for c in corta(w['b']-w['a'],W):
            h=max(w['top'](s),w['top'](s+c)); s+=c; n+=1
            r=h-2.44
            if r>0.02: n+=1/int(2.44/r)
    net=piezas(ws)[1]; print('columnas completas sin aprovechar vanos',round(n,1),'paneles', 'se bota',round(100*(1-net/(n*W*2.44)),1),'%')
    rep('ACTUAL con panel de 3,00 m en todo',ws,3.0)
