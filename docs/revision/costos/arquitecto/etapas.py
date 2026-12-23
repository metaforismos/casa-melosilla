"""Costo de primeras etapas alternativas, Casa Melosilla V23. Usa cantidades por geometría real del pedazo y precios y mermas de constructor/cubicacion.py.
Correr desde esta carpeta: PYTHONDONTWRITEBYTECODE=1 python3 etapas.py"""
import sys, io, contextlib
sys.path.insert(0,'../constructor')
from cubicacion import R,M,T,FT,u,iva,directa,alzada,tot,UF
PU={r['part']:(r['merma'],r['pu'],r['cap']) for r in R}
W={w['id']:w for w in M['muros']}
KM=25*UF*191.88/alzada(tot())            # factor de mercado llave en mano del constructor
SUPM=.65e6                               # profesional a cargo por mes [constructor]
# ---- puntos por recinto: el reparto dentro de cada zona es mío; las sumas por zona son las del constructor
LUZ=dict(gal=3,d2=2,d3=2,b2=2,of=2,hall=2,coc=2,com=2,liv=3,log=1,ext=2,suite=9); ENC=dict(gal=2,d2=3,d3=3,b2=1,of=4,hall=1,coc=5,com=2,liv=4,log=3,ext=0,suite=10)
AGUA=dict(b2=22,coc=8,log=17,suite=24); DES=dict(b2=14,coc=5,log=9,suite=16)
GAL_L=dict(d2=3.3,d3=3.3,b2=2.4,of=3.4)
def alto(w): return (lambda s:T(w['de'][1])) if w['de'][1]==w['a'][1] else (lambda s:T(s))
def ext(tr,quita=(),extra=()):
    """tramos de muro exterior [(id,s0,s1)] -> bruto, vanos, neto, largo, ventanas"""
    b=v=l=0; ven=[]; atras=0
    for i,s0,s1 in tr:
        w=W[i]; f=alto(w); n=1000; d=(s1-s0)/n; br=sum(f(s0+(k+.5)*d) for k in range(n))*d; b+=br; l+=s1-s0; vv=0
        for x in w['vanos']:
            c=(x['de']+x['a'])/2
            if s0<c<s1:
                a=(x['a']-x['de'])*((x['dintel']+x.get('dintelA',x['dintel']))/2-x.get('ante',0))
                if x['tipo']=='ventana': 
                    if (i,round(x['de'],2)) in quita: continue
                    ven.append((a,i,x['de']))
                vv+=a
        v+=vv
        if i in('norte','costado-suite'): atras+=br-vv
    for a in extra: ven.append((a,'prov',0))
    return dict(b=b,v=v,net=b-v,l=l,ven=ven,atras=atras)
def pieza(sup,tr,tab,npu,cad,cer,flo,plano,incl,azul,rec,vigas=0,maestras=0,banos=0,tina=0,puerta_ext=(),gastos=True,quita=(),extra=(),canal=None,coc=0):
    """cantidades del pedazo -> dict partida: neto con merma"""
    e=ext(tr,quita,extra); net,l=e['net'],e['l']; tn=sum(L*h for L,h in tab)-npu*.98*2.1; te=sup*FT; ut=cer+flo
    va=[a for a,_,_ in e['ven']]
    q={'Trazado y niveles':l,'Excavación de cimientos 40x60 cm':l*.24+cad*.12,'Hormigón cimiento 40x40 (G20 con 20 % bolón)':l*.16,'Sobrecimiento y murete 15x45':l*.0675,
     'Cadenas bajo tabiques que cargan 30x30':cad*.09,'Moldaje':l*.9+cad*.3,'Fierro':l*5+cad*3.5,'Ripio 10 cm + polietileno':sup,'Aislación bajo el radier, 50 mm':sup,'Radier 10 cm con malla':sup,
     'Panel SIP 114 mm OSB (panel 1,22x2,44)':net,'Soleras, uniones, tornillos, espuma':net,'Montaje (2 maestros + 2 ayudantes, 20-25 m2/día, andamio)':net,'Flete paneles muro':1 if gastos else .6,
     'Panel SIP 160 mm OSB':te,'Tornillos largos, uniones, sellos':te,'Montaje techo':te,'Flete paneles techo':1 if gastos else .6,'Vigas a la vista 12x28 laminadas':vigas*.12*.28,'Maestras ocultas 2x8 dobles':maestras,
     'Membrana de muro y techo':net+te,'Listones de cámara ventilada':net+te,'Zinc prepintado negro con hojalatería':net+te,'Canaleta y bajadas':canal if canal is not None else sum(s1-s0 for i,s0,s1 in tr if i=='norte')*1.25,'Forros de ventanas':sum(4*a**.5*1.05 for a in va),
     'Ventana PVC termopanel negra instalada':sum(va),'Puerta de entrada 1,12':puerta_ext.count('p'),'Puerta logia':puerta_ext.count('l'),
     'Tabique interior 2x2 (espacio para lana e instalaciones)':net,'Lana mineral 50 mm':net,'Yeso-cartón':net,
     'Tabique 2x3 + lana 50 + yeso-cartón 2 caras':tn,'Puertas interiores con marco y cerradura':npu,'Cielo plano yeso-cartón a 2,55':plano,'Entablado de madera clara bajo el techo':incl,
     'Cerámica o porcelanato 45x45':cer,'Piso flotante 8 mm sobre afinado':flo,'Guardapolvos':ut*1.1,'Empaste y látex muros':net+2*tn-azul,'Pintura cielo':plano,'Impermeabilización y cerámica muro':azul,
     'WC':banos,'Vanitorio y grifería':banos,'Tina con grifería (suite)':tina,'Ducha con receptáculo, grifería y shower door':banos-tina,'Extractor':banos,
     'Muebles de cocina con cubierta (mesón 2,70 + isla 2,20)':coc,'Lavaplatos, lavadero y grifería':1 if coc else 0,
     'Puntos de luz':sum(LUZ[r] for r in rec),'Enchufes':sum(ENC[r] for r in rec),'Cañerías de agua fría y caliente':sum(AGUA.get(r,0) for r in rec),'Desagües 50 a 110 mm':sum(DES.get(r,0) for r in rec),'Aseo y retiro de escombros':sup}
    if gastos: q.update({'Tablero, puesta a tierra e inscripción TE1':1,'Dos cámaras, desgrasadora, calefont o termo':1,'Instalación de faena, baño químico, andamios, herramientas':1})
    assert not set(q)-set(PU),set(q)-set(PU)
    return {k:v*(1+PU[k][0])*PU[k][1] for k,v in q.items()},e
s_=lambda d,caps=None:sum(v for k,v in d.items() if not caps or PU[k][2][:2].strip() in caps)
G=2.55; hh=3.12
# ================= control: la zona B y la A calculadas con esta función deben dar lo mismo que la cubicación
def B(): return pieza(66.96,[('norte',4.2,16.6),('patio',4.2,16.6)],[(12.4,G)]+[(4.04,G)]*4,4,12.4,16.8-1.78+8.85,46.26-8.85,16.8-1.776+12.34*2+8.85+12.73,0,20,['gal','d2','d3','b2','of'],maestras=24,banos=1,gastos=False)
def A(): return pieza(77.04,[('norte',16.6,25),('patio',16.6,18.4),('living-patio',5.4,10.2),('frente-living',18.4,25),('autos',0,10.2)],[(4.04,hh),(1.36,.24),(3.6,2.93),(3,3.14)],1,9,9.77+27.46,72.8-37.23,9.77,63.03,7,['hall','coc','com','liv','log','ext'],vigas=5.2+30+12.88,maestras=6,puerta_ext=('p','l'),gastos=False,coc=4.9)
# ================= provisorios y agregados de la etapa (netos)
YC=u(.2653)*1.1; SIPm=iva(58770)/2.9768*1.15+4500*1.05+11000+YC; PIEL=u(.0491*1.1+.1662*1.05+.4308*1.1)
def corte(L,h,abierto,ch=250000):
    """cierre provisorio: piel sobre todo, panel solo donde no queda tabique definitivo, borde de radier, remates de techo"""
    return L*h*PIEL+abierto*h*SIPm+L*20000+ch
PAS=400000
COC=iva(1500000)+u(3.1882+1.1541)                      # cocina sencilla del constructor
CAL=iva(1.1e6); ACS=iva(1.9e6)-u(6.8975)               # split (energía: 0,9–1,3 M) · termo con bomba de calor (1,45–2,3 M) en vez de calefont
CLO=iva(408000+350000)+150000                          # clósets de melamina y bodega metálica (interiores) + instalarlos
def lana_fuera(m2): return m2*14000                    # lana rígida 50 por fuera, instalada con distanciador [e]
def ajustes(d,e,cer_bano,ut,rec,menos_gal,tab2=0):
    """versión recomendada: SIP 114 + yeso RF 15, lana por fuera solo al cerro y costado, techo SIP 160, radier sellado, 3 ventanas de galería, marco blanco atrás, puertas de 2,00"""
    a={}
    net=e['net']
    a['muro: sin tabiquillo ni lana interior, yeso RF15']=-net*(u(.1674+.1015)*1.05-1500)
    a['lana por fuera al cerro y costado']=lana_fuera(e['atras'])
    pis=d['Cerámica o porcelanato 45x45']+d['Piso flotante 8 mm sobre afinado']+d['Guardapolvos']
    a['piso: radier sellado, porcelanato solo en baño']=-(pis-(ut-cer_bano)*7000-cer_bano*u(.7423)*1.1-ut*1.1*1.08*u(.0768)*.6)
    a['ventanas de galería de menos']=-menos_gal*(4.21*(185000+5500*2)-4.21*(SIPm+1500+PIEL+14000))
    ba=sum(x for x,i,_ in e['ven'] if i in('norte','costado-suite'))-menos_gal*4.21
    a['marcos blancos atrás']=-ba*37000
    return a
def informe(n,sup,d,e,prov,extra,meses,cer_bano,ut,mg,coc=True,ver=False):
    aj=ajustes(d,e,cer_bano,ut,None,mg); base=sum(d.values())+prov+PAS+(COC if coc else 0)
    ag=CAL+ACS+CLO+extra
    full=base+ag; rec=full+sum(aj.values())
    dir_f=directa(full,SUPM*meses)/1e6; dir_r=directa(rec,SUPM*meses)/1e6; al=alzada(rec)/1e6
    r=dict(n=n,sup=sup,base=dir_f,rec=dir_r,al=al,alm=al*KM,ven=sum(x for x,_,_ in e['ven']),net=e['net'],prov=directa(prov)/1e6,neto=rec,aj={k:directa(v)/1e6 for k,v in aj.items()})
    RES.append(r)
    print(f"{n:70s}{sup:6.1f} m2 | compra dueño: terminación completa {dir_f:5.1f} · recomendada {dir_r:5.1f} | constructora {al:5.1f}–{al*KM:5.1f} | total dueño {dir_r+12.9:5.1f} / {dir_r+22:5.1f} | constructora {al+12.9:5.1f}–{al*KM+12.9:5.1f} / {al+22:5.1f}–{al*KM+22:5.1f} | falta {dir_r+12.9-60:5.1f} / {dir_r+22-60:5.1f} | {dir_r/sup*1e3:4.0f} mil/m2 | cierre {directa(prov)/1e6:.1f}")
    if ver:
        for k,v in r['aj'].items(): print('      ',k,round(v,2))
    return r
RES=[]
if __name__=='__main__':
    a,_=A(); b,_=B()
    print('CONTROL  A',round(sum(a.values())/1e6,2),'cubicación',round((tot(None,'A')-PU['Viga transversal laminada 14x38 (apoyo de las 3 de 10 m)'][1]*.2873*1.05)/1e6,2),' B',round(sum(b.values())/1e6,2),'cubicación',round(tot(None,'B')/1e6,2))
    print('factor mercado',round(KM,3),' agregados (split, termo, clósets, bodega) directa',round(directa(CAL+ACS+CLO)/1e6,1),' cocina',round(directa(COC)/1e6,2))
    slid=3.96
    # 1. D3 + baño 2 + oficina + hall/cocina/comedor: x 7,5–22,0
    def uno(gal=True):
        return pieza(78.3,[('norte',7.5,22),('patio',7.5,18.4)],[(9.1,G)]+[(4.04,G)]*3+[(4.04,hh),(1.36,.24),(3.6,2.93)],3,9.1+3.6,8.85,9.1*1.2+12.34+12.73+27.46,9.1*1.2+12.34+8.85+12.73,27.46,20,['gal','d3','b2','of','hall','coc','com','ext'],vigas=4*5.2,maestras=15,banos=1,puerta_ext=('p',),extra=(slid,))
    d,e=uno(); ut=9.1*1.2+12.34+8.85+12.73+27.46
    pr=corte(5.4,3.05,1.36)+corte(5.4,3.05,1.8)+corte(3.6,3.36,3.6)-slid*(SIPm+PIEL)
    u1=informe('1. D3+baño2+oficina+cocina-comedor (x 7,5–22,0; y 0–5,40)',78.3,d,e,pr,0,5,8.85,ut,1,ver=True)
    # 1b con logia: x 7,5–25,0
    d,e=pieza(94.5,[('norte',7.5,25),('patio',7.5,18.4),('autos',0,5.4)],[(9.1,G)]+[(4.04,G)]*3+[(4.04,hh),(1.36,.24),(3.6,2.93),(3,3.14)],4,9.1+6.6,8.85+9.77,9.1*1.2+12.34+12.73+27.46+4.85,9.1*1.2+12.34+8.85+12.73+9.77,32.3,20,['gal','d3','b2','of','hall','coc','com','log','ext'],vigas=4*5.2+2*1.74,maestras=18,banos=1,puerta_ext=('p','l'),quita=(('autos',4.18),),extra=(slid,))
    pr=corte(5.4,3.05,1.36)+corte(6.6,3.36,6.6)-slid*(SIPm+PIEL)
    informe('1b. lo mismo con logia (x 7,5–25,0)',94.5,d,e,pr,0,6,8.85,ut+9.77+4.85,1)
    # 2. baño 2 + oficina + cocina-comedor: x 10,8–22,0, un dormitorio
    def dos(): return pieza(60.48,[('norte',10.8,22),('patio',10.8,18.4)],[(5.8,G)]+[(4.04,G)]*2+[(4.04,hh),(1.36,.24),(3.6,2.93)],2,5.8+3.6,8.85,5.8*1.2+12.73+27.46,5.8*1.2+8.85+12.73,27.46,20,['gal','b2','of','hall','coc','com','ext'],vigas=4*5.2,maestras=9,banos=1,puerta_ext=('p',),extra=(slid,))
    d,e=dos(); ut2=5.8*1.2+12.73+8.85+27.46
    pr=corte(5.4,3.05,1.36)+corte(5.4,3.05,1.8)+corte(3.6,3.36,3.6)-slid*(SIPm+PIEL)
    informe('2. baño2+oficina+cocina-comedor, 1 dormitorio (x 10,8–22,0)',60.48,d,e,pr,0,4.5,8.85,ut2,1)
    # 2b idem con pieza temporal de 3,4 x 2,4 en el lugar del comedor (tabique y puerta que después se sacan)
    tmp=(3.4+2.4)*3.1*PU['Tabique 2x3 + lana 50 + yeso-cartón 2 caras'][1]*1.08+PU['Puertas interiores con marco y cerradura'][1]+2*PU['Enchufes'][1]+PU['Puntos de luz'][1]
    informe('2b. lo mismo + pieza temporal en el comedor (2 dormitorios)',60.48,d,e,pr,tmp,4.5,8.85,ut2,1)
    # 3. baño 2 + oficina + cocina-comedor + logia usada como pieza de la niña: x 10,8–25,0
    d,e=pieza(76.68,[('norte',10.8,25),('patio',10.8,18.4),('autos',0,5.4)],[(5.8,G)]+[(4.04,G)]*2+[(4.04,hh),(1.36,.24),(3.6,2.93),(3,3.14)],3,5.8+6.6,8.85,5.8*1.2+12.73+27.46+4.85+9.77,5.8*1.2+8.85+12.73+9.77,32.3,20,['gal','b2','of','hall','coc','com','log','ext'],vigas=4*5.2+2*1.74,maestras=12,banos=1,puerta_ext=('p','l'),quita=(('autos',4.18),),extra=(slid,))
    pr=corte(5.4,3.05,1.36)+corte(6.6,3.36,6.6)-slid*(SIPm+PIEL)
    informe('3. baño2+oficina+cocina-comedor+logia como pieza (x 10,8–25,0)',76.68,d,e,pr,0,5,8.85,ut2+9.77+4.85,1)
    # 4. bloque del living: dos piezas temporales en el living, baño en la logia: x 16,6–25,0 completo
    d,e=pieza(77.04,[('norte',16.6,25),('patio',16.6,18.4),('living-patio',5.4,10.2),('frente-living',18.4,25),('autos',0,10.2)],[(4.04,hh),(1.36,.24),(3.6,2.93),(3,3.14)],1,9,9.77,63.03,9.77,63.03,14,['hall','coc','com','liv','log','ext'],vigas=5.2+30+12.88,maestras=6,banos=1,puerta_ext=('p','l'))
    tm4=(6.4*3.4+4.6*3.7)*PU['Tabique 2x3 + lana 50 + yeso-cartón 2 caras'][1]*1.08+2*PU['Puertas interiores con marco y cerradura'][1]+.2873*1.3*1.05*PU['Vigas a la vista 12x28 laminadas'][1]
    informe('4. bloque del living con 2 piezas temporales y baño en la logia (x 16,6–25)',77.04,d,e,corte(5.4,3.05,1.36),tm4,5.5,9.77,72.8,0)
    # 5. suite + D2, estar-cocina en el dormitorio principal: x 0–7,5 + ala
    d,e=pieza(65.7,[('norte',0,7.5),('patio',4.2,7.5),('suite-patio',5.4,11.4),('frente-suite',0,4.2),('costado-suite',0,11.4)],[(3.3,G),(4.04,G),(4.04,G),(6.9,G),(2.6,G),(1.28,3.54),(2.92,.99),(1.6,G)],4,3.3+12.3,9.86,3.3*1.2+12.34+6.3+7.77+17.36,3.3*1.2+12.34+9.86+6.3+7.77,17.36,24,['gal','d2','suite'],vigas=17.36,maestras=15,banos=1,tina=1,puerta_ext=('p',))
    informe('5. suite + D2, con cocina-estar en el dormitorio principal (x 0–7,5)',65.7,d,e,corte(5.4,3.05,1.36),0,5,9.86,57.6,0)
    # 6. D2+D3+baño 2 + oficina y hall unidos como cocina-estar: x 4,2–18,4
    d,e=pieza(76.68,[('norte',4.2,18.4),('patio',4.2,18.4)],[(9.0,G)]+[(4.04,G)]*4,3,12.4,8.85,9*1.2+24.68+27.0,9*1.2+24.68+8.85+27,0,20,['gal','d2','d3','b2','of','hall','ext'],maestras=27,banos=1,puerta_ext=('p',))
    pr=corte(5.4,3.05,1.36)+corte(5.4,3.05,5.4)
    informe('6. D2+D3+baño2 + oficina y hall unidos como cocina-estar (x 4,2–18,4)',76.68,d,e,pr,0,5,8.85,71.3,2)
