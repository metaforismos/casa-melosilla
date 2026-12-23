"""Cubicación Casa Melosilla V23. Zonas: A hall+cocina+comedor+living+logia, B galería+dorm 2 y 3+baño 2+oficina, C suite, G generales.
Precio unitario = costo directo NETO instalado (sin gastos generales, utilidad ni IVA). Correr: python3 cubicacion.py"""
import csv, json
from modulacion import M,A as ALT,T
UF=41614.21
SUP=dict(A=77.04,B=66.96,C=47.88); TOT=sum(SUP.values()); FT=199.06/191.88
def u(x): return x*UF
def iva(x): return x/1.19
MV='MINVU DS27 Valparaíso 2026'; MP='Megapanel, 23-dic-2026'; ES='estimado por mí'
# ---- muros por zona (medido del modelo)
def zona(w,s):
    i=w['id']
    if i=='norte': return 'C' if s<4.2 else 'B' if s<16.6 else 'A'
    if i=='patio': return 'B' if s<16.6 else 'A'
    return 'C' if 'suite' in i else 'A'
br=dict(A=0,B=0,C=0); va=dict(A=0,B=0,C=0); lg=dict(A=0,B=0,C=0); ven=dict(A=[],B=[],C=[]); 
for w in M['muros']:
    if not w.get('ext'): continue
    h=w['de'][1]==w['a'][1]; i=0 if h else 1; a,b=w['de'][i],w['a'][i]
    top=(lambda s,y=w['de'][1]:T(y)) if h else (lambda s:T(s))
    n=2000; d=(b-a)/n
    for k in range(n):
        s=a+(k+.5)*d; z=zona(w,s); br[z]+=top(s)*d; lg[z]+=d
    for v in w['vanos']:
        z=zona(w,(v['de']+v['a'])/2); L=v['a']-v['de']; H=(v['dintel']+v.get('dintelA',v['dintel']))/2-v.get('ante',0)
        va[z]+=L*H
        if v['tipo']=='ventana': ven[z].append(L*H)
net={z:br[z]-va[z] for z in br}
tb=dict(A=12.59+.33+10.53+9.43,B=31.62+10.30*4,C=17.59+6.63+4.53+2.88+4.08)   # tabiques brutos; D2-suite va en B
pu=dict(A=1.12*2.1,B=(3*.98+1.04)*2.1,C=(.92+1.04)*2.1); tn={z:tb[z]-pu[z] for z in tb}
plano=dict(A=9.77,B=1.36*0+16.80-1.48*1.2+12.34*2+8.85+12.73,C=1.48*1.2+9.86+6.30+7.77); incl=dict(A=63.03,B=0,C=17.36)
cer=dict(A=9.77+27.46,B=16.80-1.78+8.85,C=1.78+9.86); util=dict(A=72.80,B=16.80-1.78+46.26,C=1.78+9.86+6.3+7.77+17.36); flo={z:util[z]-cer[z] for z in util}
azul=dict(A=7,B=20,C=24)
cad=dict(A=5.4+3.6,B=12.4,C=5.4+6.9)   # cadenas bajo tabiques que cargan techo
R=[]
def add(cap,part,un,q,merma,pu,f,nota='',cls='medido'):
    """q dict por zona (neto)"""
    if not isinstance(q,dict): q={'G':q}
    R.append(dict(cap=cap,part=part,un=un,q=q,merma=merma,pu=pu,f=f,nota=nota,cls=cls))
def x(d,k): return {z:v*k for z,v in d.items()}
def s2(d,e): return {z:d.get(z,0)+e.get(z,0) for z in set(d)|set(e)}
techo=x(SUP,FT)
F='1 Fundación y radier'
add(F,'Trazado y niveles','m',lg,0,u(.2117),MV)
add(F,'Excavación de cimientos 40x60 cm','m3',s2(x(lg,.24),x(cad,.12)),.10,u(.4159),MV)
add(F,'Hormigón cimiento 40x40 (G20 con 20 % bolón)','m3',x(lg,.16),.05,u(5.0873),MV,'sin mecánica de suelos','supuesto')
add(F,'Sobrecimiento y murete 15x45','m3',x(lg,.0675),.05,u(4.7497),MV,'incluye murete de 13,5 cm sobre el piso','supuesto')
add(F,'Cadenas bajo tabiques que cargan 30x30','m3',x(cad,.09),.05,u(4.7692),MV,'','supuesto')
add(F,'Moldaje','m2',s2(x(lg,.9),x(cad,.3)),.05,u(.4058),MV,'','supuesto')
add(F,'Fierro','kg',s2(x(lg,5),x(cad,3.5)),.07,u(.0602),MV,'','supuesto')
add(F,'Ripio 10 cm + polietileno','m2',SUP,.05,u(.1299+.0452),MV)
add(F,'Aislación bajo el radier, 50 mm','m2',SUP,.05,u(.1774),MV,'espesor lo define energía','supuesto')
add(F,'Radier 10 cm con malla','m2',SUP,.03,u(.5445+.0509),MV,'el modelo dibuja losa de 15','medido')
S='2 Muros exteriores SIP'
add(S,'Panel SIP 114 mm OSB (panel 1,22x2,44)','m2',net,.15,iva(58770)/2.9768,MP,'merma con plano de corte, muro a muro')
add(S,'Soleras, uniones, tornillos, espuma','m2',net,.05,4500,ES,'','estimado')
add(S,'Montaje (2 maestros + 2 ayudantes, 20-25 m2/día, andamio)','m2',net,0,11000,ES,'','estimado')
add(S,'Flete paneles muro','gl',x(net,1/sum(net.values())),0,350000,ES,'','estimado')
C='3 Techo SIP y vigas'
add(C,'Panel SIP 160 mm OSB','m2',techo,.08,iva(67546)/2.9768,MP)
add(C,'Tornillos largos, uniones, sellos','m2',techo,.05,4000,ES,'','estimado')
add(C,'Montaje techo','m2',techo,0,11000,ES,'','estimado')
add(C,'Flete paneles techo','gl',x(SUP,1/TOT),0,350000,ES,'','estimado')
VM=dict(A=2*0+5.2+3*10+2*6.44,B=0,C=4*4.34)
add(C,'Vigas a la vista 12x28 laminadas','m3',x(VM,.12*.28),.05,623373*1.25,'CYPE Chile GL24h (sin fecha) + 25 % montaje','','medido')
add(C,'Viga transversal laminada 14x38 (apoyo de las 3 de 10 m)','m3',dict(A=5.4*.14*.38),.05,623373*1.25,'CYPE Chile GL24h (sin fecha) + 25 % montaje','no está en el modelo','propuesto')
add(C,'Maestras ocultas 2x8 dobles','m',dict(A=6,B=24,C=9),.10,9000,ES,'','estimado')
Z='4 Piel: membrana, cámara y zinc negro'
add(Z,'Membrana de muro y techo','m2',s2(net,techo),.10,u(.0491),MV)
add(Z,'Listones de cámara ventilada','m2',s2(net,techo),.05,u(.1662),MV)
add(Z,'Zinc prepintado negro con hojalatería','m2',s2(net,techo),.10,u(.4308),MV,'acanalado o PV8, no emballetado')
add(Z,'Canaleta y bajadas','m',dict(A=11,B=15,C=7),.05,u(.3401),MV)
add(Z,'Forros de ventanas','m',{z:sum(4*a**.5*1.05 for a in ven[z]) for z in ven},.10,5500,ES,'','estimado')
V='5 Ventanas y puertas exteriores'
add(V,'Ventana PVC termopanel negra instalada','m2',{z:sum(ven[z]) for z in ven},0,185000,'MINVU RM 2025 vía CalculaObra (nov-2026) y Eficlim 2026 + 25 % color','')
add(V,'Puerta de entrada 1,12','un',dict(A=1),0,450000,ES,'','estimado')
add(V,'Puerta logia','un',dict(A=1),0,u(5.44+1.2316),MV)
L='6 Lana mineral y yeso-cartón en muros exteriores'
add(L,'Tabique interior 2x2 (espacio para lana e instalaciones)','m2',net,.05,u(.1674),MV)
add(L,'Lana mineral 50 mm','m2',net,.05,u(.1015),MV)
add(L,'Yeso-cartón','m2',net,.10,u(.2653),MV)
I='7 Tabiques interiores'
add(I,'Tabique 2x3 + lana 50 + yeso-cartón 2 caras','m2',tn,.08,u(.2135+.1015+2*.2653),MV)
add(I,'Puertas interiores con marco y cerradura','un',dict(A=1,B=4,C=2),0,u(1.3206+.6442+1.0833)*1.4,MV+' x1,4 (medio)')
E='8 Cielos'
add(E,'Cielo plano yeso-cartón a 2,55','m2',plano,.08,u(.1914+.1905),MV)
add(E,'Entablado de madera clara bajo el techo','m2',incl,.08,u(.3164+.12),MV)
P='9 Pisos y pintura'
add(P,'Cerámica o porcelanato 45x45','m2',cer,.10,u(.7423),MV,'baños, logia, galería, hall y cocina','supuesto')
add(P,'Piso flotante 8 mm sobre afinado','m2',flo,.07,u(.4882+.2544),MV,'','supuesto')
add(P,'Guardapolvos','m',x(util,1.1),.08,u(.0768),MV,'','estimado')
add(P,'Empaste y látex muros','m2',{z:net[z]+2*tn[z]-azul[z] for z in net},.05,u(.0609+.1128),MV)
add(P,'Pintura cielo','m2',plano,.05,u(.0609+.1128),MV)
B='10 Baños'
add(B,'Impermeabilización y cerámica muro','m2',azul,.10,u(.1204+.4605),MV,'ducha completa y zócalos','estimado')
add(B,'WC','un',dict(B=1,C=1),0,u(2.8372)*1.5,MV+' x1,5 (medio)')
add(B,'Vanitorio y grifería','un',dict(B=1,C=1),0,u(1.2988+.9152)*2.5,MV+' x2,5 (con mueble)')
add(B,'Tina con grifería (suite)','un',dict(C=1),0,u(3.6616+1.1287)*1.5,MV+' x1,5 (medio)','reemplaza la ducha dibujada')
add(B,'Ducha con receptáculo, grifería y shower door','un',dict(B=1),0,u(2.5+1.1287)*1.3+290000,MV+' + shower door Sodimac 284-358 mil sin instalar (nov-2026)','','estimado')
add(B,'Extractor','un',dict(B=1,C=1),0,u(2.04),MV)
K='11 Cocina y logia'
add(K,'Muebles de cocina con cubierta (mesón 2,70 + isla 2,20)','m',dict(A=4.9),0,iva(475000),'JyS 2026: 400-550 mil/m con cubierta')
add(K,'Lavaplatos, lavadero y grifería','gl',dict(A=1),0,u(5.5844+1.1541+1.6193+.4325),MV)
Q='12 Electricidad'
add(Q,'Puntos de luz','un',dict(A=12,B=11,C=9),0,u(2.27),MV,'sin lámparas','estimado')
add(Q,'Enchufes','un',dict(A=15,B=13,C=10),0,u(2.3275),MV,'','estimado')
add(Q,'Tablero, puesta a tierra e inscripción TE1','gl',1,0,u(3.1571*1.5+.9836)+250000,MV+' + trámite estimado','','estimado')
W_='13 Agua y alcantarillado interior'
add(W_,'Cañerías de agua fría y caliente','m',dict(A=25,B=22,C=24),.08,u(.2392),MV,'','estimado')
add(W_,'Desagües 50 a 110 mm','m',dict(A=14,B=14,C=16),.08,u(.2929),MV,'','estimado')
add(W_,'Dos cámaras, desgrasadora, calefont o termo','gl',1,0,u(2*3.6577+3.5898+6.8975),MV)
G='14 Faena'
add(G,'Instalación de faena, baño químico, andamios, herramientas','gl',1,0,u(17.0172)+6*90000+1000000,MV+' + '+ES,'','estimado')
add(G,'Aseo y retiro de escombros','m2',SUP,0,u(.1425),MV)
CASCARA={F,S,C,Z,V}
def tot(caps=None,zonas='ABCG'):
    t=0
    for r in R:
        if caps and r['cap'] not in caps: continue
        for z,q in r['q'].items():
            if z in zonas: t+=q*(1+r['merma'])*r['pu']
    return t
MO=.35
def directa(cd,sup=0,imp=.12): return (cd*((1-MO)*1.19+MO)+sup)*(1+imp)      # compras con IVA, mano de obra sin IVA, profesional a cargo aparte
def alzada(cd,imp=.05): return cd*1.25*1.19*(1+imp)
f=lambda v:f'{v/1e6:7.2f}'
if __name__=='__main__':
    print('muros netos',{k:round(v,2) for k,v in net.items()},round(sum(net.values()),2),'vanos',{k:round(v,2) for k,v in va.items()},'vent',{k:round(sum(v),2) for k,v in ven.items()},'largo',{k:round(v,2) for k,v in lg.items()})
    print('tabiques',{k:round(v,1) for k,v in tb.items()},sum(tb.values()),'util',util,sum(util.values()))
    caps=[]; [caps.append(r['cap']) for r in R if r['cap'] not in caps]
    print(f"{'capítulo':50s}{'A':>8}{'B':>8}{'C':>8}{'G':>8}{'total neto':>11}{'directa':>9}{'alzada':>9}  %")
    TT=tot()
    for c in caps:
        l=[tot({c},z) for z in 'ABCG']; t=sum(l); print(f'{c:50s}'+''.join(f' {f(v)}' for v in l)+f'   {f(t)}  {f(directa(t))}  {f(alzada(t))}  {100*t/TT:4.1f}')
    for n,cs in(('CÁSCARA CERRADA',CASCARA),('TERMINACIONES + faena',set(caps)-CASCARA),('TOTAL',None)):
        l=[tot(cs,z) for z in 'ABCG']; t=sum(l); print(f'{n:50s}'+''.join(f' {f(v)}' for v in l)+f'   {f(t)}  {f(directa(t))}  {f(alzada(t))}')
    print('UF/m2 total: directo',round(directa(TT)/UF/TOT,1),'alzada',round(alzada(TT)/UF/TOT,1),'| cáscara alzada',round(alzada(tot(CASCARA))/UF/TOT,1),'directa',round(directa(tot(CASCARA))/UF/TOT,1))
    with open('cubicacion.csv','w',newline='',encoding='utf-8-sig') as fh:
        w=csv.writer(fh,delimiter=';'); w.writerow(['Capítulo','Partida','Unidad','Cant A','Cant B','Cant C','Cant generales','Cantidad neta','Merma %','Cantidad con merma','P. unitario neto CLP','Total neto CLP','Administración directa CLP','Suma alzada CLP','Tipo de cantidad','Fuente del precio','Nota'])
        n=lambda v,d=2:str(round(v,d)).replace('.',',')
        for r in R:
            q=sum(r['q'].values()); qm=q*(1+r['merma']); t=qm*r['pu']
            w.writerow([r['cap'],r['part'],r['un'],*[n(r['q'].get(z,0)) for z in 'ABCG'],n(q),n(r['merma']*100,0),n(qm),round(r['pu']),round(t),round(directa(t)),round(alzada(t)),r['cls'],r['f'],r['nota']])
        w.writerow(['TOTAL','','','','','','','','','','',round(TT),round(directa(TT)),round(alzada(TT)),'','UF 23-dic-2026 = 41.614,21',''])
