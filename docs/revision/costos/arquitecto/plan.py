"""Costo del plan recomendado por etapas (E1 a E5), viga cruzada y sol. Usa etapas.py. Correr desde esta carpeta."""
import math
import etapas as q
from etapas import *
q.RES.clear()
m=lambda v:v/1e6
ZINCALUM=u(.0491*1.1+.1662*1.05)+9000*1.1                  # cierre provisorio con plancha sin pintar [e]
def corte2(L,h,abierto,ch=250000): return L*h*ZINCALUM+abierto*h*SIPm+L*20000+ch
REM=u(17.0172)+3*90000+500000+600000                       # volver a montar faena y desarmar cierre [constructor]
def total(n,sup,net,meses,exact=None):
    d=directa(net,SUPM*meses)/1e6; al=alzada(net)/1e6; print(f'{n:60s}{sup:6.1f} m2  compra dueño {d:5.1f}   constructora {al:5.1f}–{al*KM:5.1f}'); return d,al
# ---------- E1: x 4,2–18,4; y 0–5,40
g3=1  # 3 ventanas de 2,44 en la galería, todas dentro de E1; el modelo tiene 5 de 2,63
d,e=pieza(76.68,[('norte',4.2,18.4),('patio',4.2,18.4)],[(9.0,G)]+[(4.04,G)]*4,3,12.4,8.85,9*1.2+24.68+27.0,9*1.2+24.68+8.85+27,0,20,['gal','d2','d3','b2','of','hall','ext'],maestras=27,banos=1,puerta_ext=('p',))
aj=ajustes(d,e,8.85,71.3,None,5-3*2.44/2.63)
pr=corte2(5.4,3.05,1.36)+corte2(5.4,3.05,5.4)
PV=2.46*185000*1.3-450000          # la puerta del patio es vidriada y laminada, con cerradura (V24) [e]
n1=sum(d.values())+PV+pr+PAS+COC+CAL+ACS+CLO+sum(aj.values())
print('E1 desglose, compra dueño (M con IVA y 12 % de imprevistos)')
grupos={'Fundación y radier aislado':['1'],'Muros, techo y vigas':['2','3'],'Membrana y zinc':['4'],'Ventanas y puerta':['5'],'Yeso y lana de muros':['6'],'Tabiques, puertas y cielos':['7','8'],'Pisos y pintura':['9'],'Baño':['10'],'Electricidad, agua y desagüe':['12','13'],'Faena y aseo':['14']}
c=lambda k:PU[k][2].split()[0]
for g,cs in grupos.items(): print(f"   {g:34s}{directa(sum(v for k,v in d.items() if c(k) in cs))/1e6:6.1f}")
for k,v in dict(list(aj.items())+[('Cierres provisorios',pr),('Pasadas para lo que sigue',PAS),('Cocina sencilla',COC),('Split x2',CAL),('Termo con bomba de calor (diferencia con calefont)',ACS),('Clósets y bodega metálica',CLO)]).items(): print(f'   {k:50s}{directa(v)/1e6:6.1f}')
print(f'   Profesional a cargo, 5 meses {directa(0,SUPM*5)/1e6:5.1f}')
e1=total('E1 dormitorios (x 4,2–18,4)',76.68,n1,5)
imp=directa(n1,SUPM*5)-directa(n1,SUPM*5,)/1.12; print('   imprevistos incluidos',round(imp/1e6,1),' sin termo caro ni bodega',round(directa(n1-ACS-iva(350000),SUPM*5)/1e6,1))
# ---------- E2: x 18,4–25; y 0–10,2: cocina, comedor, living, logia (cocina definitiva, cielo de madera, piso porcelanato en todo)
d2,e2=pieza(67.32,[('norte',18.4,25),('living-patio',5.4,10.2),('frente-living',18.4,25),('autos',0,10.2)],[(3.6,2.93),(3,3.14)],1,6.6,9.77+27.46-8.9,72.8-(27.46-8.9+9.77)-8.9,9.77,63.03-8.9,7,['coc','com','liv','log'],vigas=30+12.88,maestras=6,puerta_ext=('p','l'),gastos=False,coc=4.9)
aj2={'muro':-e2['net']*(u(.1674+.1015)*1.05-1500),'lana':lana_fuera(e2['atras']+21.85)}   # lana también en el costado del quincho
viga=6.6*.14*.42*1.05*PU['Vigas a la vista 12x28 laminadas'][1]
taboh=(4.04*hh+3.4*G)*PU['Tabique 2x3 + lana 50 + yeso-cartón 2 caras'][1]*1.08+PU['Puertas interiores con marco y cerradura'][1]   # cerrar la oficina
MARCO=2*140*4800                  # dos marcos de acero de 140 kg: muro x=25 (y 3,46–7,28) y frente del living [e]
menos=-(1.10*2.2-(1.8-1.7)*2.2)*(SIPm+PIEL)-.1*2.2*185000   # vano nuevo de la puerta principal (V24)
CLR=iva(500000)                   # clóset de abrigos en el recibidor [e]
n2=sum(d2.values())+MARCO+menos+CLR+sum(aj2.values())+viga+taboh+REM+PU['Tablero, puesta a tierra e inscripción TE1'][1]*.5+iva(.9e6)
e2_=total('E2 cocina, comedor, living y logia (x 18,4–25; y 0–10,2)',67.32,n2,5.5)
# ---------- E3: suite x 0–4,2 (con paso x 2,6–4,2)
d3,e3=pieza(47.88,[('norte',0,4.2),('suite-patio',5.4,11.4),('frente-suite',0,4.2),('costado-suite',0,11.4)],[(6.9,G),(2.6,G),(1.28,3.54),(2.92,.99),(1.6,G)],2,12.3,9.86+1.78,31.43,1.78+9.86+6.3+7.77,17.36,24,['suite'],vigas=17.36,maestras=9,banos=1,tina=1,gastos=False)
aj3={'muro':-e3['net']*(u(.1674+.1015)*1.05-1500),'lana':lana_fuera(e3['atras'])}
sd=PU['Ducha con receptáculo, grifería y shower door'][1]*.75      # además de la tina, ducha
n3=sum(d3.values())+sum(aj3.values())+sd+REM+iva(.9e6)+iva(2.0e6)  # split + vestidor sencillo
e3_=total('E3 suite con tina y ducha',47.88,n3,4)
# ---------- E4 terraza, techo único, quincho, paneles
ac=22*u(.1267); vid=iva(136850)*1.08; zn=u(.4308)*1.1
hx=60.77*u(.4697)+71.4*ac+35.4*vid+36*zn+120*u(.104+.1388); en=0     # V24: sin vidrio en la entrada antigua ni camino del frente
print('E4: terraza+techo+autos',round(directa(hx)/1e6,1),' vidrio entrada',round(directa(en)/1e6,1),' + quincho 2,5 + 10 paneles 6,6–7,8 =',round(directa(hx+en)/1e6+2.5+7.2,1),' constructora',round(alzada(hx+en)/1e6+4+7.8,1))
print('E5 piscina 12 (9–18)')
s=e1[0]+e2_[0]+e3_[0]+directa(hx+en)/1e6+9.7+12; print('ahorro V24 (vidrio de la entrada y camino):',round(directa(9.6*(ac+vid)+35.52*u(.4697))/1e6,1)); print('SUMA E1–E5 dueño',round(s,1),' + E0 12,9–22 =',round(s+12.9),round(s+22),' | terminar piso, cielo y clósets de E1 (E2 no lo trae): ',round(directa(-aj['piso: radier sellado, porcelanato solo en baño'])/1e6,1))
print('lana por fuera vs dentro, casa completa: ',round(directa(191.61*(u(.1674+.1015)*1.05-1500)-lana_fuera(42.58+37.06+21.85))/1e6,1),'M menos;  costo de la lana de afuera',round(directa(lana_fuera(42.58+37.06+21.85))/1e6,1))
print('techo SIP114+lana rígida vs SIP160:',round(directa(199.06*(14000*1.05-(iva(67546)-iva(58770))/2.9768*1.08))/1e6,1),'M más; lana blanda sobre cielo plano de dormitorios (97 m2):',round(directa(97*u(.1015)*1.05)/1e6,1))
# ---------- viga cruzada
def viga_(L,trib,b,h,q_=1.6e3,E=11.5e9):
    w=q_*trib; Mx=w*L*L/8; W=b*h*h/6; I=b*h**3/12; return Mx/W/1e6,5*w*L**4/384/E/I*1000,w*L/2/1e3
Ty=lambda y:2.95+.12*y-.24
for y,L,tr,h in((3.6,5.4,5.0,.38),(5.4,6.6,5.0,.42),(5.4,6.6,5.0,.48)):
    s_,f,Rz=viga_(L,tr,.14,h); print(f'viga y={y} luz {L} 14x{h*100:.0f}: tensión {s_:.1f} MPa, baja {f:.0f} mm (L/{L*1000/f:.0f}), apoyo {Rz:.0f} kN; bajo el techo {Ty(y):.2f}; libre a ras {Ty(y)-h:.2f}, bajo las otras {Ty(y)-.28-h:.2f}')
for Lx in(5.3,4.8): print('viga 12x28 luz',Lx,[round(x,1) for x in viga_(Lx,1.26,.12,.28)])
# ---------- sol directo (cielo despejado, lat -33,3) sobre vidrio vertical según giro del frente
def sol(n,az_f,ini=0,fin=24,horiz=lambda a:0):
    la=math.radians(-33.3); de=math.radians(23.45*math.sin(math.radians(360*(284+n)/365))); t=0; hs=0
    for k in range(24*12):
        H=math.radians((k/12-12)*15); sa=math.sin(la)*math.sin(de)+math.cos(la)*math.cos(de)*math.cos(H)
        if sa<=0.02: continue
        al=math.asin(sa); ca=(math.sin(de)-math.sin(al)*math.sin(la))/(math.cos(al)*math.cos(la)); az=math.degrees(math.acos(max(-1,min(1,ca)))); az=az if H<0 else 360-az
        if math.degrees(al)<horiz(az): continue
        dni=1000*.7**((1/sa)**.678); c=math.cos(al)*math.cos(math.radians(az-az_f))
        if c>0: t+=dni*c/12/1000; hs+=1/12
    return t,hs
for az in(90,75,60,45,0): 
    w,h=sol(172,az); v,hv=sol(15,az); print(f'frente a {az:3d}° (90=oriente, 0=norte): 21-jun {w:.1f} kWh/m2 y {h:.1f} h de sol; 15-ene {v:.1f} kWh/m2 y {hv:.1f} h')
# ---------- agua de techo
print('agua de techo: 191,9 m2 x 0,45 m/año =',round(191.9*.45),'m3; tormenta 60 mm =',round(191.9*.06,1),'m3 en 25 m de canaleta')
print('recorrido cama principal a cocina ~',round(7.4+14+2.7,1),'m')

# ---------- V24: machones del muro x = 25
v=[('logia, puerta',2.56,3.46),('puerta principal',3.80,4.90),('comedor, corredera',5.25,6.95),('living, corredera',7.28,9.48)]
y=0; 
for n,a,b in v+[('fin',10.2,10.2)]:
    h=(Ty(y)+Ty(a))/2; print(f'machón y {y:.2f}–{a:.2f}: {a-y:.2f} m, alto {h:.2f}, alto/ancho {h/(a-y):.1f}', '(sirve de arriostre)' if h/(a-y)<=2 else '(no cuenta como arriostre)'); y=b
P=26*.15*1.55/1.70; print(f'viga y=5,40 sobre el dintel del comedor, a 15 cm de la jamba: momento {P:.1f} kNm; dintel 2 piezas de 45x190: {P*1e3/(2*.045*.19**2/6)/1e6:.1f} MPa')
for n,largo,vs in(('frente del living',6.6,(2.44,2.44)),('frente de la suite',4.2,(2.9,))): print(n,'muro lleno',round(largo-sum(vs),2),'m en',len(vs)+1,'pedazos')
print('superficie por cara exterior (muro 22,5): casa',round(25.225*5.625+4.425*6+6.825*4.8,1),' E1',round(14.2*5.625,1),' E1+E2',round(20.9*5.625+6.825*4.8,1),' techo terraza+autos',11.9*6)
