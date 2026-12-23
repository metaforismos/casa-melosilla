"""Paneles solares Casa Melosilla. Python puro.
Entradas que otros expertos pueden cambiar: ENTRADAS (abajo) o un JSON por argumento:
  python3 solar.py entradas.json
Claves del JSON: calefaccion_c, acs_c, acs_ab, estufa_ab (12 valores kWh electricos/mes, ene..dic).
"""
import json, math, sys, os
AQUI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(AQUI, 'datos')
MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']
DIAS = [31,28,31,30,31,30,31,31,30,31,30,31]
LAT, LON = math.radians(-33.32), -71.41
R = math.radians

# ---------------- ENTRADAS ----------------
ENTRADAS = dict(
  # provisorio hasta que el experto en calefaccion entregue lo suyo (ver calefaccion_provisoria)
  calefaccion_c=None, acs_c=None,
  acs_ab=[0]*12,                                   # calefon a gas
  estufa_ab=[0,0,0,5,12,18,18,15,8,4,0,0],         # ventilador / encendido de estufa a pellet
)
_f = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "entradas.json")
if os.path.exists(_f): ENTRADAS.update(json.load(open(_f)))

TARIFA = dict(compra=38.243+0.855+127.506+26.732+79.685, venta=81.049)   # Edecsa, comuna Casablanca, 1-sep-2026, con IVA
TARIFA27 = dict(compra=TARIFA['compra']*(1-0.085), venta=None)
baja_neta = TARIFA['compra']*0.085/1.19
TARIFA27['venta'] = TARIFA['venta'] - baja_neta                           # inferencia: toda la baja esta en la energia

PANEL = dict(w=585, largo=2.278, ancho=1.134, kg=27.5, gamma=-0.0030)
# precio llave en mano publicado (SolarPro, oct-2026): kW -> CLP
PRECIO = [(3,3.87e6),(4,5.16e6),(5,5.75e6),(6,6.175e6),(8,7.6e6),(10,8.9e6)]
def precio(kw):
    p = PRECIO
    if kw <= p[0][0]: return p[0][1] - (p[0][0]-kw)*0.65e6
    for (a,x),(b,y) in zip(p,p[1:]):
        if kw <= b: return x+(y-x)*(kw-a)/(b-a)
    return p[-1][1] + (kw-10)*0.65e6

# ---------------- CLIMA ----------------
gsa = json.load(open(os.path.join(D,'gsa.json')))['monthly']['data']
horas = []
for y in range(2021,2026):
    p = json.load(__import__('gzip').open(os.path.join(D,f'power_{y}.json.gz')))['properties']['parameter']
    for k in p['ALLSKY_SFC_SW_DWN']:
        g,dn,df,t,v = (p[x][k] for x in ('ALLSKY_SFC_SW_DWN','ALLSKY_SFC_SW_DNI','ALLSKY_SFC_SW_DIFF','T2M','WS10M'))
        if min(g,dn,df,t,v) < -900: g=dn=df=0; t=15; v=2
        horas.append((int(k[:4]),int(k[4:6]),int(k[6:8]),int(k[8:10]),g,dn,df,t,v))
def sol(y,m,d,h):
    n = sum(DIAS[:m-1])+d; B = 2*math.pi*(n-1)/365
    eot = 229.18*(0.000075+0.001868*math.cos(B)-0.032077*math.sin(B)-0.014615*math.cos(2*B)-0.04089*math.sin(2*B))
    dec = 0.006918-0.399912*math.cos(B)+0.070257*math.sin(B)-0.006758*math.cos(2*B)+0.000907*math.sin(2*B)-0.002697*math.cos(3*B)+0.00148*math.sin(3*B)
    ts = h+0.5+LON/15+eot/60; w = R(15*(ts-12))
    sz = math.sin(LAT)*math.sin(dec)+math.cos(LAT)*math.cos(dec)*math.cos(w)
    el = math.asin(max(-1,min(1,sz)))
    # componentes: este, norte, arriba
    e = -math.cos(dec)*math.sin(w); nn = math.sin(dec)*math.cos(LAT)-math.cos(dec)*math.sin(LAT)*math.cos(w)
    return el, math.atan2(e,nn), n, ts      # azimut desde el norte, + al este
# escala mensual para calzar con Global Solar Atlas (Solargis, 250 m)
S = [[0,0,0] for _ in range(12)]; N = [0]*12
for y,m,d,h,g,dn,df,t,v in horas:
    S[m-1][0]+=g; S[m-1][1]+=dn; S[m-1][2]+=df
esc = [[gsa['GHI'][i]*5000/S[i][0], gsa['DNI'][i]*5000/S[i][1], gsa['DIF'][i]*5000/S[i][2]] for i in range(12)]
Tm=[0]*12; c=[0]*12
for x in horas: Tm[x[1]-1]+=x[7]; c[x[1]-1]+=1
dT=[gsa['TEMP'][i]-Tm[i]/c[i] for i in range(12)]

# ---------------- HORIZONTE: cerro 24 % desde y=-1.6 (igual que el modelo) y arboles ----------------
def cerro(dist_y):      # dist_y: metros hacia el cerro contados desde y=0
    d = max(0, dist_y-1.6); return 0.24*(d*d/6 if d<3 else d-1.5)
def horizonte(az, y, z, arbol, primera=5.0):
    """angulo de elevacion (rad) del cerro y de la copa hacia el azimut az, visto desde (y,z)."""
    cw = math.cos(az - R(-90))                    # coseno respecto del poniente
    if cw <= 0.02: return 0.0, 0.0
    hc = ha = 0.0
    for s in (2,4,6,8,10,13,17,22,30,45,70,110,170,250):
        a = max(0,s-y)
        hc = max(hc, math.atan((cerro(a)-z)/(s/cw)))
        if arbol and a >= primera: ha = max(ha, math.atan((cerro(a)+arbol-z)/(s/cw)))
    return hc, max(ha,hc)

def simula(incl, azs, y, z, sombra='sin', arbol=8.0, pasa=0.2, kwp=1.0):
    """kWh/kWp por mes y perfil horario medio [mes][hora local UTC-3/-4 -> hora solar]. incl %, azs grados desde N (+E)."""
    b = math.atan(incl/100); ga = R(azs)
    AZ = [R(a) for a in range(-180,180,5)]
    H = {round(math.degrees(a)): (horizonte(a,y,z,arbol if sombra=='arboles' else 0) if sombra!='sin' else (0,0)) for a in AZ}
    # fraccion de difusa bloqueada (cielo isotropo sobre plano casi horizontal): integral sen^2(h)
    fc = sum(math.sin(H[k][0])**2 for k in H)/len(H); fa = sum(math.sin(H[k][1])**2 for k in H)/len(H)
    svf = 1 - fc - (fa-fc)*(1-pasa)
    suc = [0.07,0.07,0.07,0.06,0.03,0.02,0.02,0.02,0.03,0.05,0.06,0.07]     # suciedad: 5 % de caida, 2-3 lavados
    mes=[0]*12; perfil=[[0]*24 for _ in range(12)]; poa_m=[0]*12
    for yy,m,d,h,g,dn,df,t,v in horas:
        if g<=0: continue
        el,az,n,ts = sol(yy,m,d,h)
        if el<=0.02: continue
        e=esc[m-1]; dn*=e[1]; df*=e[2]; g=dn*math.sin(el)+df; t+=dT[m-1]
        ci = math.sin(el)*math.cos(b)+math.cos(el)*math.sin(b)*math.cos(az-ga)
        ci=max(0,ci)
        iam = max(0,1-0.05*(1/max(ci,0.08)-1)) if ci>0 else 0
        q = round(math.degrees(az)/5)*5; q = -180 if q==180 else q; hc,ha = H[q]
        fb = 0 if el<hc else (pasa if el<ha else 1)
        poa = dn*ci*iam*fb + df*(1+math.cos(b))/2*0.95*svf + g*0.2*(1-math.cos(b))/2
        poa_m[m-1]+=dn*ci+df*(1+math.cos(b))/2
        tc = t+poa/(25+6.84*v*0.5)
        p = poa/1000*(1+PANEL['gamma']*(tc-25))*(1-suc[m-1])
        p *= 0.97*0.985*0.985*0.99*0.99      # inversor, cables, desajuste, disponibilidad, primer año
        p = min(p,0.97)
        mes[m-1]+=p/5; perfil[m-1][int(ts)%24]+=p/5/DIAS[m-1]
    # febrero bisiesto: despreciable
    return dict(mes=mes, anual=sum(mes), perfil=perfil, poa=[x/5000 for x in poa_m], svf=svf)

# ---------------- CONSUMO ----------------
def cte(x): return [x*DIAS[i]/30.42 for i in range(12)]
inv = [0,0,.2,.4,.7,1,1,.9,.6,.4,.2,0]           # indice de invierno
BASE = {  # kWh/mes: (casa completa, primera etapa)
 'refrigerador':        ([32]*12,[32]*12),
 'congelador':          ([25]*12,[25]*12),
 'lavadora':            ([10]*12,[10]*12),
 'secadora':            ([15+35*k for k in inv],[10+30*k for k in inv]),
 'cocina, horno, hervidor':([57]*12,[57]*12),
 'luces':               ([12+16*k for k in inv],[7+9*k for k in inv]),
 'TV':                  ([18]*12,[14]*12),
 'computadores e internet':([35]*12,[35]*12),
 'otros (plancha, aspirar, standby)':([25]*12,[20]*12),
}
base_full=[sum(v[0][i] for v in BASE.values()) for i in range(12)]
base_e1  =[sum(v[1][i] for v in BASE.values()) for i in range(12)]
piscina=[0.55*h*DIAS[i] for i,h in enumerate([7,7,5,4,2,2,2,2,3,4,5,7])]
pozo=[36,34,30,20,12,10,10,10,14,20,28,34]
auto=cte(15000*0.18/0.9/12)
def calefaccion_provisoria():
    UA=470; COP=3.3; base=16; usa=0.8
    gd=[max(0,base-gsa['TEMP'][i])*DIAS[i] for i in range(12)]
    gd=[g if g>30 else 0 for g in gd]
    return [UA*24*g/1000*usa/COP for g in gd]
def acs_provisoria():
    ag=[18,18,17,15,14,12,11,11,12,14,15,17]
    return [((150*(45-ag[i])+2*180/7*(42-ag[i]))*1.163/1000+1.2)/2.8*DIAS[i] for i in range(12)]
cal_c = ENTRADAS['calefaccion_c'] or calefaccion_provisoria()
acs_c = ENTRADAS['acs_c'] or acs_provisoria()
suma=lambda *l:[sum(x) for x in zip(*l)]
CASOS={
 'a':dict(n='1a etapa, lena/pellet, calefon gas', u={'base':base_e1,'agua caliente':ENTRADAS['acs_ab'],'calefaccion':ENTRADAS['estufa_ab'],'piscina':[0]*12,'pozo':pozo}),
 'b':dict(n='Completa, lena/pellet, calefon gas', u={'base':base_full,'agua caliente':ENTRADAS['acs_ab'],'calefaccion':ENTRADAS['estufa_ab'],'piscina':piscina,'pozo':pozo}),
 'c':dict(n='Completa, toda electrica',           u={'base':base_full,'agua caliente':acs_c,'calefaccion':cal_c,'piscina':piscina,'pozo':pozo}),
}
for k in CASOS: CASOS[k]['t']=suma(*CASOS[k]['u'].values())
CASOS['c+auto']=dict(n='Toda electrica + 1 auto', u={**CASOS['c']['u'],'auto':auto}); CASOS['c+auto']['t']=suma(*CASOS['c+auto']['u'].values())
CASOS['b+auto']=dict(n='Lena + 1 auto', u={**CASOS['b']['u'],'auto':auto}); CASOS['b+auto']['t']=suma(*CASOS['b+auto']['u'].values())

# perfiles por hora solar (0..23), suman 1
def norm(l): s=sum(l); return [x/s for x in l]
PB=norm([1.6,1.4,1.3,1.3,1.3,1.6,3,4.2,3.8,3.6,3.8,4.2,5,4.6,3.8,3.8,4.2,5.4,7,8.2,8.2,7,4.6,2.6])
SOLAR=norm([0]*10+[1]*6+[0]*8)              # bomba, termo: programados 10-16 h
CAL=norm([1,1,1,1,2,4,6,6,5,4,3,3,3,3,3,4,5,7,8,8,7,5,3,1])
NOCHE=norm([1]*6+[0]*17+[1])                # auto de noche
PER={'base':PB,'agua caliente':SOLAR,'calefaccion':CAL,'piscina':SOLAR,'pozo':SOLAR,'auto':NOCHE}

def balance(caso, perfil, kwp, tar):
    comp=vend=auto_c=0; saldo=0; cuenta0=cuenta1=0; pagos=0
    for i in range(12):
        L=[sum(CASOS[caso]['u'][u][i]/DIAS[i]*PER[u][h] for u in CASOS[caso]['u']) for h in range(24)]
        # dispersion dia a dia: 3 tipos de dia (despejado 1.25, medio 1.0, nublado .45) pesos .5 .28 .22 -> media 1.0
        im=ex=0
        for f,w in ((1.22,.5),(1.0,.3),(0.45,.2)):
            for h in range(24):
                g=perfil[i][h]*kwp*f; im+=w*max(0,L[h]-g)*DIAS[i]; ex+=w*max(0,g-L[h])*DIAS[i]
        comp+=im; vend+=ex
        cuenta0+=CASOS[caso]['t'][i]*tar['compra']
        c=im*tar['compra']; cr=ex*tar['venta']+saldo
        usa=min(c,cr); saldo=cr-usa; cuenta1+=c-usa
    gen=sum(sum(p)*DIAS[i] for i,p in enumerate(perfil))*kwp
    ahorro_sin_pago=cuenta0-cuenta1; ahorro=ahorro_sin_pago+saldo      # saldo: se paga una vez al año (<=20 kW residencial)
    return dict(gen=gen,comp=comp,vend=vend,auto=gen-vend,ahorro=ahorro,saldo=saldo,cuenta0=cuenta0,cuenta1=cuenta1)

# ---------------- DISTRIBUCION ----------------
def cabe(largo_x, largo_y, a, b, borde, junta=0.02):
    return max(0,int((largo_x-2*borde+junta)//(a+junta))), max(0,int((largo_y-2*borde+junta)//(b+junta)))

if __name__=='__main__':
    f=lambda l,d=0:' '.join(f'{x:6.{d}f}' for x in l)
    print('meses            ',' '.join(f'{m:>6}' for m in MES))
    print('GHI GSA kWh/m2   ',f(gsa['GHI']),sum(gsa['GHI']))
    lug={
     'autos sin sombra': (5,0,3.0,2.45,'sin'),
     'autos con cerro':  (5,0,3.0,2.45,'cerro'),
     'autos cerro+arb':  (5,0,3.0,2.45,'arboles'),
     'terraza cerro+arb':(5,0,3.0,2.75,'arboles'),
     'casa sin sombra':  (12,-90,2.7,3.35,'sin'),
     'casa fondo cerro+arb':(12,-90,2.7,3.35,'arboles'),
     'casa living cerro+arb':(12,-90,7.8,3.95,'arboles'),
     'optimo 29 N sin':  (55.4,0,3.0,2.45,'sin'),
    }
    RES={}
    for k,(i,a,y,z,s) in lug.items():
        RES[k]=simula(i,a,y,z,s); r=RES[k]
        print(f'{k:22}',f(r['mes']),f"{r['anual']:7.0f} kWh/kWp  panel {r['anual']*PANEL['w']/1000:5.0f}  cielo {r['svf']:.3f}")
    for ar in (0.001,5,8,12):
        print('autos, arboles de',ar,'m:',round(simula(5,0,3.0,2.45,'arboles',arbol=ar)['anual']), ' casa living:',round(simula(12,-90,7.8,3.95,'arboles',arbol=ar)['anual']))
    print('por fila (y) autos con arboles 8 m:',[round(simula(5,0,y,2.45,'arboles')['anual']) for y in (0.7,1.85,3.0,4.15,5.3)])
    print()
    for k,c in CASOS.items():
        print(f"== {k}: {c['n']}: {sum(c['t']):.0f} kWh/año, {sum(c['t'])/12:.0f}/mes")
        for u,l in c['u'].items(): print(f'   {u:16}',f(l),f'{sum(l):7.0f}')
        print(f"   {'TOTAL':16}",f(c['t']),f"{sum(c['t']):7.0f}")
    print('detalle base completa:',{u:round(sum(v[0])) for u,v in BASE.items()}, round(sum(base_full)), 'etapa1',round(sum(base_e1)))
    A=RES['autos cerro+arb']; pk=A['anual']*PANEL['w']/1000
    print('\nTARIFA',TARIFA,'\n2027',TARIFA27, '\nkWh/panel',pk)
    for k,c in CASOS.items(): print(k,'paneles para cubrir el año:',sum(c['t'])/pk, math.ceil(sum(c['t'])/pk-0.15), ' 610W:',sum(c['t'])/(A['anual']*.62))
    print('por cada 100 kWh/mes:',1200/pk,'paneles')
    print('\nPLATA (paneles sobre autos, con sombra). extra marquesina 0,5 M')
    for tar,nt in ((TARIFA,'sep-26'),(TARIFA27,'2027 estimada')):
        for k in CASOS:
            print(nt,k)
            for n in (4,5,8,10,12,15,20):
                kw=n*PANEL['w']/1000; b=balance(k,A['perfil'],kw,tar); inv_=precio(kw)+0.5e6
                van=-inv_-0.6e6/1.06**12+sum((b['ahorro']*(1-0.004)**t-0.012*inv_)/1.06**t for t in range(1,26))
                print(f"  {n:3} pan {kw:5.2f} kW gen {b['gen']:6.0f} autoc {b['auto']/b['gen']*100:3.0f}% iny {b['vend']:6.0f} ahorro {b['ahorro']/1e3:6.0f}k (saldo pagado {b['saldo']/1e3:4.0f}k) cuenta {b['cuenta0']/1e3:6.0f}->{b['cuenta1']/1e3:6.0f}k inv {inv_/1e6:5.2f}M retorno {inv_/(b['ahorro']-0.012*inv_):4.1f} VAN6% {van/1e6:5.1f}M")
    json.dump({k:dict(mes=[x*PANEL['w']/1000 for x in r['mes']],anual_kwp=r['anual']) for k,r in RES.items()},open(os.path.join(AQUI,'resultado.json'),'w'),indent=1)
