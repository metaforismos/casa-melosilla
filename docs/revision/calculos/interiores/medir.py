# Casa Melosilla V23: pasos libres. Solo lee el modelo. Metros.
import json,math,heapq,sys
M=json.load(open(__file__.rsplit('/',1)[0]+'/../../../../modelo/v23.json'))
R={r['id']:r['rects'] for r in M['recintos']}
mu=[q for q in M['muebles'] if not q.get('fuera') and q['tipo']not in('auto','tv') and not q.get('sobre')]
def rects_muro(w,abrir=True):
    e=w['esp']/2; h=w['de'][1]==w['a'][1]; i=0 if h else 1; a,b=w['de'][i],w['a'][i]; c=w['de'][1-i]
    if w.get('base',0)>2: return []
    cor=sorted((v['de'],v['a']) for v in w['vanos'] if v['tipo'] in('puerta','corredera'))
    out=[];p=a-e
    for d,f in cor: out.append((p,d)); p=f
    out.append((p,b+e))
    return [(x0,c-e,x1,c+e) if h else (c-e,x0,c+e,x1) for x0,x1 in out]
MUROS=[r for w in M['muros'] for r in rects_muro(w)]
def hojas():
    o=[]
    for w in M['muros']:
        h=w['de'][1]==w['a'][1]; c=w['de'][1 if h else 0]; e=w['esp']/2
        for v in w['vanos']:
            if v['tipo']!='puerta': continue
            L=v['a']-v['de']; b=v['de'] if v['bisagra']=='de' else v['a']; g=v['giro']; t=.04
            b0=b if v['bisagra']=='de' else b-t
            o.append(((b0,min(c,c+g*L),b0+t,max(c,c+g*L)) if h else (min(c,c+g*L),b0,max(c,c+g*L),b0+t),v['recinto'],(b,c) if h else (c,b),L,g,h))
    return o
H=hojas()
def corta(a,b,tol=1e-6): return min(a[2],b[2])-max(a[0],b[0])>tol and min(a[3],b[3])-max(a[1],b[1])>tol
def dist(a,b):
    dx=max(0,a[0]-b[2],b[0]-a[2]); dy=max(0,a[1]-b[3],b[1]-a[3]); return math.hypot(dx,dy)
def giro_libre(hoja,obst):
    # barre el cuarto de circulo de la puerta y devuelve lo que topa
    (_,rec,(bx,by),L,g,h)=hoja; top=set()
    w=[v for q in M['muros'] for v in q['vanos'] if v.get('recinto')==rec and v['tipo']=='puerta'][0]
    s=1 if w['bisagra']=='de' else -1
    for k in range(0,91,2):
        for m in range(1,41):
            r=L*m/40; a=math.radians(k)
            x,y=(bx+s*r*math.cos(a),by+g*r*math.sin(a)) if h else (bx+g*r*math.sin(a),by+s*r*math.cos(a))
            for q in obst:
                a0,b0,c0,d0=q['rect']
                if a0<x<c0 and b0<y<d0: top.add(q.get('nombre') or q['tipo'])
    return top
# --- camino mas ancho en una grilla de 2 cm
P=.02
def grilla(extra=(),quitar=(),hoj=True,muros=None):
    X0,Y0,X1,Y1=0,0,25.2,11.4; nx,ny=round((X1-X0)/P),round((Y1-Y0)/P)
    g=[bytearray(nx) for _ in range(ny)]
    obs=list(muros if muros is not None else MUROS)+[q['rect'] for q in mu if q not in quitar]+[tuple(e) for e in extra]
    if hoj: obs+=[q[0] for q in H]
    for a,b,c,d in obs:
        for j in range(max(0,round(b/P)),min(ny,round(d/P))):
            i0,i1=max(0,round(a/P)),min(nx,round(c/P))
            if i1>i0: g[j][i0:i1]=b'\1'*(i1-i0)
    INF=1e9
    # distancia euclidiana exacta en dos pasadas
    col=[[0]*nx for _ in range(ny)]
    for i in range(nx):
        k=10**4
        for j in range(ny):
            k=0 if g[j][i] else k+1; col[j][i]=k
        k=10**4
        for j in range(ny-1,-1,-1):
            k=0 if g[j][i] else k+1
            if k<col[j][i]: col[j][i]=k
    D=[]
    for j in range(ny):
        f=[v*v for v in col[j]]; v=[0]*nx; z=[0.0]*(nx+1); k=0; z[0]=-INF; z[1]=INF
        for q in range(1,nx):
            s=((f[q]+q*q)-(f[v[k]]+v[k]**2))/(2*q-2*v[k])
            while s<=z[k]:
                k-=1; s=((f[q]+q*q)-(f[v[k]]+v[k]**2))/(2*q-2*v[k])
            k+=1; v[k]=q; z[k]=s; z[k+1]=INF
        k=0; o=[0.0]*nx
        for q in range(nx):
            while z[k+1]<q: k+=1
            o[q]=math.sqrt((q-v[k])**2+f[v[k]])
        D.append(o)
    return D,nx,ny
def ruta(G,a,b):
    D,nx,ny=G; s=(round(a[1]/P),round(a[0]/P)); t=(round(b[1]/P),round(b[0]/P))
    best={s:D[s[0]][s[1]]}; pq=[(-best[s],s)]; prev={}; vis=set()
    while pq:
        w,(j,i)=heapq.heappop(pq)
        if (j,i) in vis: continue
        vis.add((j,i))
        if (j,i)==t: break
        for dj,di in((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            u=(j+dj,i+di)
            if 0<=u[0]<ny and 0<=u[1]<nx and u not in vis:
                n=min(-w,D[u[0]][u[1]])
                if n>best.get(u,0): best[u]=n; prev[u]=(j,i); heapq.heappush(pq,(-n,u))
    if t not in vis: return None,None
    c=t; m=(9e9,None)
    while True:
        d=D[c[0]][c[1]]
        if d<m[0]: m=(d,(round(c[1]*P,2),round(c[0]*P,2)))
        if c==s: break
        c=prev[c]
    return round((2*m[0]-1)*P,2),m[1]
F=lambda x:f'{x:.2f}'.replace('.',',')
def q(tipo,n=0): return [m for m in mu if m['tipo']==tipo][n]['rect']
if __name__=='__main__':
    print('== RECINTOS'); 
    for r in M['recintos']: print(r['nombre'],[(F(a[2]-a[0]),F(a[3]-a[1])) for a in r['rects']],F(sum((a[2]-a[0])*(a[3]-a[1]) for a in r['rects'])))
    C=[m['rect'] for m in mu if m['tipo']=='cama']; K=[m['rect'] for m in mu if m['tipo']=='closet']
    print('== CAMAS (lado cerro, lado frente, pie)')
    for n,c,rr in(('Principal',C[0],R['dorm-1'][0]),('D2',C[1],R['dorm-2'][0]),('D3',C[2],R['dorm-3'][0])):
        print(n,'cerro->muro',F(c[1]-rr[1]),'frente',F(rr[3]-c[3]),'pie',F(rr[2]-c[2]),'m2',F((rr[2]-rr[0])*(rr[3]-rr[1])))
    print('closet D2->cama',F(C[1][1]-K[1][3]),' D3',F(C[2][1]-K[2][3]),' vestidor frente a closet',F(R['vestidor'][0][3]-K[0][3]))
    print('TV 75 dormitorio: pantalla->almohada (ojo a 0,45 del respaldo)',F(3.975-(C[0][0]+.45)))
    o=R['oficina'][0]; print('Oficina: cama lado',F(o[2]-C[3][2]),'pie->escritorio',F(q('escritorio')[1]-C[3][3]),'cama->closet',F(K[3][0]-C[3][2]),'closet frente',F(q('escritorio')[1]-K[3][3]),'escritorio->muro der',F(o[2]-q('escritorio')[2]))
    I=q('isla');ms=q('meson');rf=q('refrigerador');cm=R['comun']; L=q('lavadora');cg=q('congelador');dp=q('despensa');lo=R['logia'][0]
    print('== COCINA isla-meson',F(I[1]-ms[3]),'isla-refri',F(I[1]-rf[3]),'isla-muro hall',F(I[0]-cm[0][0]),'isla-muro logia',F(cm[0][2]-I[2]),'refri-muro hall',F(rf[0]-cm[0][0]),'meson->muro logia',F(cm[0][2]-ms[2]))
    lv=[m for m in M['muebles'] if m['tipo']=='lavaplatos'][0]['rect']; en=[m for m in M['muebles'] if m['tipo']=='encimera'][0]['rect']
    print('meson libre: refri-lavaplatos',F(lv[0]-ms[0]),'lavaplatos-encimera',F(en[0]-lv[2]),'encimera-fin',F(ms[2]-en[2]),'total',F(lv[0]-ms[0]+en[0]-lv[2]+ms[2]-en[2]))
    T=q('mesa'); S=[m['rect'] for m in mu if m['tipo']=='silla']; so=[m['rect'] for m in mu if m['tipo']=='sofa']
    print('== COMEDOR mesa->isla',F(T[1]-I[3]),'silla cerro->isla',F(min(s[1] for s in S)-I[3]),'mesa->muro logia',F(T[1]-3.66),'silla cerro->muro logia',F(min(s[1] for s in S)-3.66),'mesa->sofa',F(so[0][1]-T[3]),'silla frente->sofa',F(so[0][1]-max(s[3] for s in S)),'cabecera der silla->muro',F(24.9-max(s[2] for s in S)),'cabecera izq silla->muro patio',F(min(s[0] for s in S)-18.5))
    print('== LIVING sofa->ventana frente',F(10.1-so[0][3]),'chaise->ventana',F(10.1-so[1][3]),'sofa->corredera terraza',F(24.9-so[0][2]),'sofa izq->muro patio',F(so[0][0]-18.5),'respaldo->frente',F(10.1-so[0][1]))
    print('ojo en sofa (0,45 del respaldo) -> muro frente',F(10.1-so[0][1]-.45),' muro ciego lado patio: ',F(10.1-8.82),'+',F(6.12-5.3),' entre ventanas del frente',F(21.9-21.55),' muro terraza',F(7.28-5.98),F(10.1-9.48))
    print('== LOGIA lavadoras->muro',F(L[0]-lo[0]),'despensa->congelador',F(dist(dp,cg)),'puerta logia barrido vs muebles',giro_libre([h for h in H if h[1]=='Logia'][0],mu))
    print('== PASO SUITE ancho',F(R['paso-suite'][0][2]-R['paso-suite'][0][0]),'galeria',F(R['galeria'][0][3]-R['galeria'][0][1]))
    print('== BANO SUITE hoy: ducha->wc',F(q('wc')[1]-q('ducha')[3]),'wc frente->vanitorio',F(q('wc')[0]-q('vanitorio')[2]),'== BANO 2 hoy: vanitorio->muro',F(13.14-q('vanitorio',1)[2]),'wc frente',F(13.14-q('wc',1)[2]),'wc->ducha',F(q('ducha',1)[1]-q('wc',1)[3]))
    print('== GIRO DE PUERTAS (90 grados)')
    for h in H: print(h[1],'ancho vano',F(h[3]),'topa con',giro_libre(h,mu) or 'nada')
    print('== RUTAS (paso mas angosto, con muebles y hojas abiertas; +-2 cm)')
    G=grilla(); 
    for n,a,b in(('entrada->cocina',(17.6,4.6),(19.7,1.5)),('entrada->sofa',(17.6,4.6),(21,9.3)),('entrada->galeria fondo',(17.6,4.6),(3.4,.7)),('galeria->dormitorio principal',(3.4,.7),(3,7.6)),('galeria->bano suite',(3.4,.7),(1.4,3)),('dormitorio->vestidor',(3,7.6),(1.6,5.8)),('galeria->D2 ventana',(8,.7),(6.9,4.9)),('galeria->D3 ventana',(8,.7),(10.2,4.9)),('galeria->bano 2',(8,.7),(12.4,3)),('galeria->oficina escritorio',(8,.7),(15,4.2)),('cocina->logia',(19.7,1.5),(23,1.6)),('logia->puerta de la logia',(23,1.6),(24.6,2.9)),('cocina->corredera comedor',(19.7,1.5),(24.5,5)),('sofa->corredera living',(21,9.3),(24.5,8.4))):
        print(n,*ruta(G,a,b))
