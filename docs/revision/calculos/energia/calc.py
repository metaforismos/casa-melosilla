# Cálculo térmico Casa Melosilla V23. Medidas: base.md. Clima: ERA5 2021-2025 (Open-Meteo), pueblo de Casablanca.
import json, math
from collections import defaultdict
pi=math.pi
# ---------- 1. Valores U (NCh 853: resistencias en serie, promedio de límites sup/inf con madera) ----------
k=dict(OSB=.12,EPS=.0413,LR=.040,LV=.042,YC=.26,PINO=.104)   # W/mK
RSI_M,RSE_M=.12,.05     # muro, NCh 853
RSI_T,RSE_T=.09,.05     # techo flujo ascendente
def U(capas,rsi,rse_v,fm=.06):
    """capas: (esp m, k aislante, k en la franja de madera). Cámara ventilada: exterior de la cámara no cuenta, Rse=Rsi"""
    RA=rsi+rse_v+sum(e/ka for e,ka,_ in capas); RB=rsi+rse_v+sum(e/kb for e,_,kb in capas)
    sup=1/((1-fm)/RA+fm/RB)
    inf=rsi+rse_v+sum(e/((1-fm)*ka+fm*kb) for e,ka,kb in capas)
    return 2/(sup+inf)
o,e,p,y=k['OSB'],k['EPS'],k['PINO'],k['YC']
def sip(t): return [(.0111,o,o),(t-.0222,e,p),(.0111,o,o)]
yc=[(.015,y,y)]; lr=lambda t:[(t,k['LR'],p)]; ent=[(.013,p,p)]
M={'SIP 90 solo + YC':(yc+sip(.090),0),'SIP 114 + YC':(yc+sip(.114),0),'SIP 162 + YC':(yc+sip(.162),0),
   'SIP 114 + lana 50 por fuera':(yc+sip(.114)+lr(.05),0),'SIP 114 + lana 50 por dentro':(yc+lr(.05)+sip(.114),0),
   'SIP 90 + lana 50 por fuera':(yc+sip(.090)+lr(.05),0)}
T={'SIP 114':(ent+yc+sip(.114),0),'SIP 162':(ent+yc+sip(.162),0),'SIP 210':(ent+yc+sip(.210),0),
   'SIP 114 + lana 50 encima':(ent+yc+sip(.114)+lr(.05),0),'Cielo + lana vidrio 160 (entretecho ventilado)':([(.0125,y,y),(.05,k['LV'],p),(.11,k['LV'],k['LV'])],0)}
UM={n:U(c,RSI_M,RSI_M) for n,(c,_) in M.items()}; UT={n:U(c,RSI_T,RSI_T) for n,(c,_) in T.items()}
print('U MUROS (máx 0,80):'); [print(f'  {n:34s} U={u:.2f}  espesor {1000*sum(c[0] for c in M[n][0]):.0f} mm + cámara y zinc') for n,u in UM.items()]
print('U TECHO (máx 0,47):'); [print(f'  {n:46s} U={u:.2f}  espesor {1000*sum(c[0] for c in T[n][0]):.0f} mm') for n,u in UT.items()]
# piso ISO 13370 / NCh 3117
A=191.88;P=82.4
def Upiso(A,P,Rf,w=.23,lam=2.0):
    B=A/(.5*P); dt=w+lam*(.17+Rf+.04)
    return 2*lam/(pi*B+dt)*math.log(pi*B/dt+1) if dt<B else lam/(.457*B+dt)
print('U piso sin aislar %.2f, con 50 mm EPS bajo radier %.2f'%(Upiso(A,P,0),Upiso(A,P,.05/.038)))
# ---------- 2. Condensación Glaser: Text 4,8 °C/90 %, Tint 19 °C/75 % (Res. Ex. 1802) ----------
psat=lambda t:610.5*math.exp(17.269*t/(237.3+t)) if t>=0 else 610.5*math.exp(21.875*t/(265.5+t))
mu=dict(OSB=50,EPS=40,LR=1,YC=8,PINO=50,MEM=None)
def glaser(n,capas,rsi,Te=4.8,he=.9,Ti=19,hi=.75):
    # capas (nombre, esp, k, Sd)
    R=rsi+rsi+sum(c[1]/c[2] if c[2] else 0 for c in capas); S=sum(c[3] for c in capas)
    pi_,pe=hi*psat(Ti),he*psat(Te); r=rsi;s=0;worst=(9e9,None)
    tsi=Ti-(Ti-Te)*rsi/R; worst=(psat(tsi)-pi_,'superficie interior')
    for c in capas:
        r+=c[1]/c[2] if c[2] else 0; s+=c[3]; t=Ti-(Ti-Te)*r/R; pv=pi_-(pi_-pe)*s/S; m=psat(t)-pv
        if m<worst[0]: worst=(m,'tras '+c[0])
    print(f'  {n:46s} Tsi={tsi:.1f}  margen mínimo {worst[0]:.0f} Pa ({worst[1]}) ->','OK' if worst[0]>0 else 'CONDENSA')
L=lambda n,e_,k_,m:(n,e_,k_,e_*m)
YC=L('yeso',.015,y,8);OS=L('OSB',.0111,o,50);ME=('membrana',0,0,.05);PO=('barrera de vapor',0,0,50)
EP=lambda t:L('EPS',t-.0222,e,40); LA=L('lana',.05,.04,1); EN=L('entablado',.013,p,50)
print('CONDENSACIÓN (Casablanca 4,8 °C 90 %; interior 19 °C 75 %)')
glaser('Muro SIP 114',[YC,OS,EP(.114),OS,ME],.12)
glaser('Muro SIP 114 + lana por fuera',[YC,OS,EP(.114),OS,ME,LA],.12)
glaser('Muro SIP 114 + lana por dentro, sin barrera',[YC,LA,OS,EP(.114),OS,ME],.12)
glaser('Muro SIP 114 + lana por dentro, con barrera',[YC,PO,LA,OS,EP(.114),OS,ME],.12)
glaser('Techo SIP 162',[EN,YC,OS,EP(.162),OS,ME],.09)
glaser('Techo SIP 114 + lana encima',[EN,YC,OS,EP(.114),OS,ME,LA],.09)
glaser('Techo SIP 162 con fieltro asfáltico (Sd 2 m)',[EN,YC,OS,EP(.162),OS,('fieltro',0,0,2)],.09)
glaser('Canto de unión de madera, SIP 114 solo',[YC,OS,L('pino',.0918,p,50),OS,ME],.12)
# ---------- 3. Clima y sol ----------
d=json.load(__import__('gzip').open('datos/era5.json.gz'))['hourly']; N=len(d['time']); Te=d['temperature_2m']
G=d['shortwave_radiation'];DN=d['direct_normal_irradiance'];DH=d['diffuse_radiation']
mes=[int(t[5:7]) for t in d['time']]; hora=[int(t[11:13]) for t in d['time']]
lat=math.radians(-33.32); lon=-71.41
import datetime
def solpos(t):
    dt=datetime.datetime.fromisoformat(t)-datetime.timedelta(minutes=30)   # ERA5: media de la hora previa
    n=dt.timetuple().tm_yday; h=dt.hour+dt.minute/60
    b=2*pi*(n-81)/364; eot=9.87*math.sin(2*b)-7.53*math.cos(b)-1.5*math.sin(b)
    dec=math.radians(23.45)*math.sin(2*pi*(284+n)/365); H=math.radians(15*(h+(4*(lon+60)+eot)/60-12))
    sa=math.sin(lat)*math.sin(dec)+math.cos(lat)*math.cos(dec)*math.cos(H); alt=math.asin(sa)
    az=math.atan2(-math.cos(dec)*math.sin(H), math.sin(dec)*math.cos(lat)-math.cos(dec)*math.sin(lat)*math.cos(H)) # 0=N, +E
    return alt,math.degrees(az)%360
SP=[solpos(t) for t in d['time']]
AZ={'N':0,'E':90,'S':180,'O':270}
def fach(or_,horiz=0):
    r=[]
    for i in range(N):
        alt,az=SP[i]; dif=.5*DH[i]+.1*G[i]; bm=0
        if alt>0.02:
            c=math.cos(alt)*math.cos(math.radians(az-AZ[or_]))
            if c>0 and not(or_=='O' and math.degrees(alt)<horiz): bm=min(DN[i],1000)*c
        r.append((bm,dif*(.8 if or_=='O' and horiz>20 else 1)))
    return r
F={('N',0):fach('N'),('E',0):fach('E'),('S',0):fach('S'),('O',14):fach('O',14),('O',35):fach('O',35)}
def kwhm2(key,m): 
    dias=len({t[:10] for t,mm in zip(d['time'],mes) if mm==m}); return sum(a+b for (a,b),mm in zip(F[key],mes) if mm==m)/1000/dias
print('SOL kWh/m2 día vertical'); 
for m in (1,7): print('  mes',m,{f'{k_[0]}{k_[1] or ""}':round(kwhm2(k_,m),1) for k_ in F},'horizontal',round(sum(g for g,mm in zip(G,mes) if mm==m)/1000/155,1))
# ---------- 4. Modelo horario 5R1C (ISO 13790) ----------
class Z:
    def __init__(s,n,Ap,muro,techo,piso_P,vent,puertas=0,V=None,cl=165e3,am=2.5):
        s.n,s.Ap,s.muro,s.techo,s.P,s.vent,s.pu,s.V,s.cl,s.am=n,Ap,muro,techo,piso_P,vent,puertas,V,cl,am
# ventanas: (orient, horizonte, m2, factor sombra fijo)
def sim(z,Um,Ut,Uf,Uw=2.6,g=.62,ach=.4,heat=True,night=None,sh=None,qi=3.5,setd=20,setn=17,abs_t=.9,ret=False,hf=None,ex=None):
    Aw=sum(v[2] for v in z.vent); Af=z.Ap; Hw=Uw*Aw+1.7*z.pu
    Hop=Um*z.muro*1.05+Ut*z.techo*1.05; Hg=Uf*Af*1.0; Cm=z.cl*Af; Am=z.am*Af; At=4.5*Af
    Hms=9.1*Am; His=3.45*At; Hop_t=Hop+Hg; Hem=1/(1/Hop_t-1/Hms)
    Tm=18.; Tgm=14.3; out=[];Q=[0]*N
    for i in range(N):
        te=Te[i]; h=hora[i]
        Tem=(Hop*te+Hg*(Tgm+.35*(sum(Te[max(0,i-720):i+1:24])/max(1,len(range(max(0,i-720),i+1,24)))-Tgm)))/Hop_t if i%24==0 or i==0 else (Hop*te+Hg*Tg)/Hop_t
        if i%24==0: 
            w=Te[max(0,i-720):i+1:12]; Tg=Tgm+.45*(sum(w)/len(w)-Tgm); Tem=(Hop*te+Hg*Tg)/Hop_t
        sol=0
        for or_,hz,a,fs in z.vent:
            b,di=F[(or_,hz)][i]; f=fs
            if sh and or_ in sh[0] and (b+di)>200 and mes[i] in (10,11,12,1,2,3,4): f*=sh[1]
            sol+=a*.75*g*.9*f*(b+di)
        sol+=.05*abs_t*.45*(Ut*z.techo*G[i])         # techo negro con cámara ventilada
        qia=qi*Af; n=ach
        if night and night(h,te,out[-1] if out else 20,mes[i]): n=night(h,te,out[-1] if out else 20,mes[i])
        Hve=.33*n*z.V
        H1=1/(1/Hve+1/His); H2=H1+Hw; H3=1/(1/H2+1/Hms)
        fia=.5*qia; fm=Am/At*(.5*qia+sol); fst=(1-Am/At-Hw/(9.1*At))*(.5*qia+sol)
        def step(ph):
            fmt=fm+Hem*Tem+H3*(fst+Hw*te+H1*((fia+ph)/Hve+te))/H2
            tm1=(Tm*(Cm/3600-.5*(H3+Hem))+fmt)/(Cm/3600+.5*(H3+Hem)); tm=(Tm+tm1)/2
            ts=(Hms*tm+fst+Hw*te+H1*(te+(fia+ph)/Hve))/(Hms+Hw+H1)
            return tm1,(His*ts+Hve*te+fia+ph)/(His+Hve),ts
        tm1,ta,ts=step(0); sp=setd if 7<=h<23 else setn
        if heat and ta<sp:
            _,t10,_=step(10*Af); ph=10*Af*(sp-ta)/(t10-ta); tm1,ta,ts=step(ph); Q[i]=ph
        Tm=tm1; out.append(ta*.5+ts*.5 if ret else ta)
    return out,Q
def mens(Q):
    r=[0]*13
    for q,m in zip(Q,mes): r[m]+=q/1000/5
    return r[1:]
UMr,UTr=UM['SIP 114 + lana 50 por fuera'],UT['SIP 114 + lana 50 encima']; Uf0,Uf1=Upiso(A,P,0),Upiso(A,P,.05/.038)
# casa completa: ventanas en base.md; comedor bajo techo de vidrio (0,7); oriente con brazo de la U (0,85)
W=[('O',35,25.17,1),('N',0,3.96,.6),('N',0,4.84+1.25+1.68,.9),('E',0,4.23*2+4.54+4.79+3.02,1),('E',0,3.36*2+.72+3.22,.8),('S',0,4.86+.69+.95,1)]
tot=sum(v[2] for v in W); print('ventanas',round(tot,2),'(base 74,86)')
Vol=96.74*2.55+63.03*3.3+17.36*3.8; print('volumen',round(Vol))
casa=Z('casa',177.13,191.61,199.06,82.4,W,4.44,Vol)
# etapa 1 de referencia: cuerpo del living, 77 m2 brutos (8,4x5,4 + 6,6x4,8), con el muro que da al resto cerrado y aislado
Pe1=8.4+10.2+6.6+4.8+1.8+5.4; h=3.3
We1=[('O',35,2.66,1),('N',0,3.96,.6),('N',0,6.09,.9),('E',0,8.46+4.54,1),('S',0,4.86,1)]
e1=Z('etapa 1 (cuerpo del living)',72.8,Pe1*3.3-sum(v[2] for v in We1)-4.44,77.04*1.007,Pe1,We1,4.44,72.8*3.1)
Uf1e=Upiso(77.04,Pe1,.05/.038)
# etapa 1 alternativa: cuerpo de dormitorios 14 x 5,4
Pe2=2*(14.2+5.4); We2=[('O',35,21.04,1),('E',0,10.66,.8)]
e2=Z('etapa 1 alt (cuerpo dormitorios)',70,Pe2*2.9-31.7-2.1,76.7*1.007,Pe2,We2,2.1,70*2.55)
def pot(z,Um,Ut,Uf,Uw,ach,dT=20):
    r=dict(muros=Um*z.muro*1.05,techo=Ut*z.techo*1.05,piso=Uf*z.Ap*(20-9)/20,ventanas=Uw*sum(v[2] for v in z.vent)+1.7*z.pu,aire=.33*ach*z.V)
    r={a:b*dT/1000 for a,b in r.items()}; return r,sum(r.values())
print('\nPÉRDIDA A 0 °C afuera, 20 °C adentro (kW)')
for z,uf in ((casa,Uf1),(e1,Uf1e),(e2,Upiso(76.7,Pe2,.05/.038))):
    r,t=pot(z,UMr,UTr,uf,2.6,.5); print(' ',z.n,{a:round(b,2) for a,b in r.items()},'total',round(t,1),'kW; W/m2',round(1000*t/z.Ap))
r,t=pot(casa,.80,.47,Uf0,2.8,.7); print('  casa al mínimo de norma, sin aislar radier:',{a:round(b,2) for a,b in r.items()},round(t,1),'kW')
print('\nDEMANDA CALEFACCIÓN (kWh útiles/año) 20 °C día, 17 °C noche')
res={}
for z,uf in ((casa,Uf1),(e1,Uf1e),(e2,Upiso(76.7,Pe2,.05/.038))):
    _,Q=sim(z,UMr,UTr,uf); m=mens(Q); res[z.n]=m; s=sorted(Q); print(' ',z.n,round(sum(m)),'kWh;',round(sum(m)/z.Ap),'kWh/m2; meses',[round(x) for x in m],'peak 99,6 % kW',round(s[int(.996*N)]/1000,1))
def dem(**kw):
    a=dict(Um=UMr,Ut=UTr,Uf=Uf1); a.update(kw); _,Q=sim(casa,**a); return sum(mens(Q))
base=dem(); print('  variantes casa completa: base',round(base))
for n,kw in {'muro SIP 114 sin lana':dict(Um=UM['SIP 114 + YC']),'techo SIP 162':dict(Ut=UT['SIP 162']),'techo SIP 210':dict(Ut=UT['SIP 210']),'radier sin aislar':dict(Uf=Uf0),
   'DVH bajo emisivo U1,8 g0,55':dict(Uw=1.8,g=.55),'DVH control solar U1,8 g0,38':dict(Uw=1.8,g=.38),'mínimo norma (0,80/0,47, sin radier)':dict(Um=.8,Ut=.47,Uf=Uf0),'infiltración 0,7 ach':dict(ach=.7),'temperatura 19/16':dict(setd=19,setn=16),'21/19':dict(setd=21,setn=19)}.items():
    x=dem(**kw); print(f'    {n:42s}{x:7.0f}  ({x-base:+.0f})')
json.dump(res,open('demanda.json','w'))
# ---------- 5. Verano, temperatura libre por recinto ----------
print('\nVERANO sin aire acondicionado (temperatura operativa). Peak medio de los días de enero / día más caluroso 5 años / horas al año > 26 °C')
liv=Z('Living-comedor-cocina',63.03,12.96+12.64+10+5.0,63.03*1.05,20,[('N',0,3.96,.6),('N',0,6.09,.9),('E',0,8.46+4.54,1),('S',0,4.86,1),('O',14,1.34,1)],2.46,63.03*3.3)
dor=Z('Dormitorio principal',17.36+6.3,9.33+18+20,23.7*1.05,14,[('N',0,1.68,1),('E',0,7.81,1),('S',0,.95,1)],0,17.36*3.8+6.3*2.55)
d2=Z('Dormitorio 2',12.34,3.3*3.1-3.36,12.34*1.05,3.3,[('E',0,3.36,.85)],0,12.34*2.55)
def galz(hz): return Z('Galería',16.8,14*2.71-21.04,16.8*1.05,14,[('O',hz,21.04,1)],0,16.8*2.55)
nada=None
def vn(n): return lambda h,te,ti,m:(n if (ti>22 and te<ti-1 and m in(10,11,12,1,2,3,4)) else 0)
def rep(z,n,**kw):
    a=dict(Um=UMr,Ut=UTr,Uf=Uf1,heat=True,ret=True); a.update(kw); T_,_=sim(z,**a)
    dd=defaultdict(list)
    for t,x in zip(d['time'],T_): dd[t[:10]].append(x)
    j=[max(v) for k_,v in dd.items() if k_[5:7]=='01']; mx=max(max(v) for v in dd.values()); hh=sum(x>26 for x in T_)/5
    print(f'  {z.n:24s}{n:52s}{sum(j)/len(j):5.1f} /{mx:5.1f} /{hh:6.0f} h')
for z in (liv,dor,d2):
    rep(z,'todo cerrado (0,4 renov/h), DVH corriente'); rep(z,'DVH corriente + ventanas abiertas (6 renov/h)',night=vn(6)); rep(z,'control solar g 0,38, cerrado',Uw=1.8,g=.38)
    rep(z,'control solar + abiertas',Uw=1.8,g=.38,night=vn(6)); rep(z,'cortina o persiana exterior al oriente + abiertas',night=vn(6),sh=(('E',),.25))
for hz,nm in ((14,'cerro sin árboles'),(35,'con bosque a 35°')):
    z=galz(hz); rep(z,nm+', cerrada'); rep(z,nm+', 2 hojas abiertas (15 renov/h)',night=vn(15)); rep(z,nm+', control solar + 2 hojas',Uw=1.8,g=.38,night=vn(15))
# calor solar que entra un día medio de enero
for n,vs in (('living',liv.vent),('dormitorio principal',dor.vent),('galería sin árboles',galz(14).vent),('galería con bosque',galz(35).vent)):
    print('  sol que entra en enero,',n,round(sum(a*.75*.62*.9*f*kwhm2((o_,hz),1) for o_,hz,a,f in vs),1),'kWh/día')
# alero: sombra al oriente en enero sobre la ventana baja y alta
print('\nALERO de 60 cm al oriente, 15-ene, altura de sombra bajo el alero (m) y sol directo W/m2 en la ventana')
for hh in range(6,13):
    t=f'2024-01-15T{hh:02d}:00'; i=d['time'].index(t); alt,az=SP[i]; c=math.cos(math.radians(az-90)); 
    if alt>0 and c>0: print(f'  {hh+1}:00 h de verano  altura sol {math.degrees(alt):.0f}°  sombra {0.6*math.tan(alt)/c:.2f}')
