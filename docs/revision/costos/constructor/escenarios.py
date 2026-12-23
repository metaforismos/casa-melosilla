import csv
from cubicacion import *
SUPM=0.65e6  # profesional a cargo, por mes (estimado)
def D(cd,meses=0): return directa(cd,SUPM*meses)
caps=[r['cap'] for r in R]; TERM=set(caps)-CASCARA
# columnas completas sin reutilizar
import math
from modulacion import muros,corta,W
n=0
for w in muros():
    s=w['a']
    for c in corta(w['b']-w['a'],W):
        h=max(w['top'](s),w['top'](s+c))-.135; s+=c; n+=1; r=h-2.44
        if r>.15: n+=1/int(2.44/r)
print('paneles sin plan de corte',round(n), 'extra $',round((n-70)*58770/1e6,2))
print('\nPOR ZONA, millones con IVA (directa sin profesional / alzada mia / alzada a precio de mercado x1,24)')
km=25*UF*TOT/alzada(tot()); print('factor mercado',round(km,3), 'mercado 25 UF/m2 =',round(25*UF*TOT/1e6,1))
for z in 'ABCG':
    c,t=tot(CASCARA,z),tot(TERM,z); print(z,[round(x/1e6,1) for x in (D(c),D(t),D(c+t),alzada(c),alzada(t),alzada(c+t),alzada(c+t)*km)], 'por m2 directa',round(D(c+t)/SUP.get(z,1e9)/1e3))
T_=tot(); print('CASA directa con profesional 8 meses',round(D(T_,8)/1e6,1),'UF/m2',round(D(T_,8)/UF/TOT,1),'alzada',round(alzada(T_)/1e6,1))
cas=tot(CASCARA)+tot({'14 Faena'}); print('CÁSCARA + faena directa, 5 meses',round(D(cas,5)/1e6,1),'alzada',round(alzada(cas)/1e6,1),' mercado Box Panel Full+fund 19,0 UF',round(19*UF*TOT/1e6,1),' Casas Casablanca 15 UF',round(15*UF*TOT/1e6,1))
memb=sum(sum(r['q'].values())*(1+r['merma'])*r['pu'] for r in R if r['part'].startswith('Membrana'))
par=tot({F,S,C})+memb+tot({'14 Faena'})+79.3*13000; print('estructura parada (fund+SIP+techo+membrana, vanos con OSB) directa, 4 meses',round(D(par,4)/1e6,1),'alzada',round(alzada(par)/1e6,1))
# muro por m2
print('\nMURO por m2, neto directo / con IVA y 12 % imprevistos (directa)')
fr=lambda *k:sum(k)
panel=lambda p:iva(p)/2.9768*1.15; mont=4500*1.05+11000; piel=u(.0491*1.1+.1662*1.05+.4308*1.1); yc=u(.2653)*1.1
op={'a SIP 114 + yeso-cartón':panel(58770)+mont+yc,'b SIP 114 + tabiquillo 2x2 + lana 50 + YC':panel(58770)+mont+yc+u(.1674+.1015)*1.05,'c SIP 160 + YC, sin lana':panel(67546)+mont+yc,'c2 SIP 210 + YC, sin lana':panel(76688)+mont+yc,'b2 SIP 92 + tabiquillo + lana 50 + YC':panel(54747)+mont+yc+u(.1674+.1015)*1.05,'d entramado pino 2x5/2x6 + lana 120 + OSB + YC':u(.297+.2607*1.08+.1874*1.05)+yc}
for k,v in op.items(): print(f'{k:52s} {v:8.0f} {directa(v):8.0f}  con piel de zinc {directa(v+piel):8.0f}  casa entera {directa(v)*191.61/1e6:.1f} M')
# techo
t1=iva(67546)/2.9768*1.08+4000+11000; t2=u(.3217+.2607*1.08+.1874*1.05+.1284*1.05)
print('techo SIP160',round(directa(t1)),'+ cielo plano',round(directa(t1+u(.1914+.1905))),'| cercha pino+OSB+lana 200',round(directa(t2)),'+ yeso',round(directa(t2+u(.1905+.05))))
# vigas
m3=623373*1.25
print('\nVIGAS: 3 de 14x42x10 extra',round(directa(.756*m3)/1e6,2),' transversal 14x38x5,4',round(directa(5.4*.14*.38*m3)/1e6,2),' las 10 vigas',round(directa(65.44*.0336*m3)/1e6,2))
# exteriores
ac=22*u(.1267); vid=iva(136850)*1.08
ex={'Terraza: piso de hormigón 60,8 m2':60.77*u(.4697),'Techo terraza y autos: acero (22 kg/m2)':71.4*ac,'Techo terraza y autos: vidrio en todo':71.4*vid,'Vidrio de la entrada con su estructura 9,6 m2':9.6*(ac+vid),'Autos, entrada y camino (maicillo y hormigón)':120*u(.104+.1388)+35.52*u(.4697)}
print('\nEXTERIORES directa'); s=0; rows=[]
for k,v in ex.items(): s+=v; print(f'{k:52s} {directa(v)/1e6:.1f} / alzada {alzada(v)/1e6:.1f}'); rows.append((k,v))
print('suma',round(directa(s)/1e6,1),round(alzada(s)/1e6,1)); print('zinc bajo paneles 36 m2 en vez de vidrio ahorra',round(directa(36*(vid-u(.4308)))/1e6,1), '30 m2 de paneles',round(directa(30*(vid-u(.4308)))/1e6,1))
EXT=dict(solar=(5.7,6.2,8.5),quincho=(1.8,2.5,4.0),piscina=(9,12,18))
exl=directa(s)/1e6+sum(v[0] for v in EXT.values()); exp=directa(s)/1e6+sum(v[1] for v in EXT.values()); exh=alzada(s)/1e6+sum(v[2] for v in EXT.values()); print('exteriores total',round(exl,1),round(exp,1),round(exh,1))
PAR={'Agua (red o APR / pozo corto / pozo profundo)':(2,5,18),'Fosa y drenaje':(2.4,3,6),'Empalme eléctrico':(.5,2,5),'Movimiento de tierra y plataforma':(1.5,3,8),'Arquitecto, cálculo, suelo, permiso y recepción':(6.5,9,14)}
pl,pp,ph=[sum(v[i] for v in PAR.values()) for i in range(3)]; print('parcela',pl,pp,ph)
print('TODO: directa',round(D(T_,8)/1e6+exp+pp,0),' constructora mercado',round(25*UF*TOT/1e6+exh+pp,0))
# escenarios
def prov(caras):  # muro provisorio por corte: piel barata sobre el tabique que queda afuera
    m2=5.4*3.05; return caras*(m2*1.1*u(.0491+.1662+.4308)+5.4*20000+1.36*3.05*(op['a SIP 114 + yeso-cartón'])+250000)
print('\nmuro provisorio por corte directa',round(directa(prov(1))/1e6,2)); pas=400000
rem=u(17.0172)+3*90000+500000+600000; print('volver a instalar faena + desarmar, directa',round(directa(rem)/1e6,1))
coc=iva(1500000)+u(3.1882+1.1541)
def esc(n,cd,m,par):
    d=D(cd,m)/1e6; a=alzada(cd)/1e6; print(f'{n:62s} obra directa {d:5.1f}  alzada {a:5.1f} a {a*km:5.1f} | + parcela {par:4.1f} = {d+par:5.1f} / {a+par:5.1f} a {a*km+par:5.1f} | falta para 60: {d+par-60:5.1f}')
G=tot(None,'G')
esc('(i) cáscara completa cerrada, nada adentro (agua/fosa/luz después)',cas,5,PAR['Movimiento de tierra y plataforma'][1]+9)
esc('(i-b) estructura parada con membrana, sin zinc ni ventanas',par,4,12)
b=tot(None,'B')+G+prov(2)+pas+coc; esc('(ii) B habitable con cocina chica en la oficina (67 m2)',b,5,pp); esc('     idem, parcela barata',b,5,pl)
ecoB=12.63*(185000+5500*2)-12.63*(op['b SIP 114 + tabiquillo 2x2 + lana 50 + YC']+piel); ecoB+= (sum(ven['B'])-12.63)*37000
esc('     idem + 2 ventanas de galería (de 5) y marcos blancos',b-ecoB,5,pp); esc('     idem, parcela barata',b-ecoB,5,pl)
c=tot(None,'C')+G+prov(1)*1.0+pas+coc; esc('(iii) C suite habitable con cocina chica en el vestidor (48 m2)',c,4,pp); esc('     idem, parcela barata',c,4,pl)
ab=tot(None,'AB')+G+prov(1)+pas; esc('A+B terminado (144 m2)',ab,7,pp)
esc('todo',T_,8,pp)
bs=tot(CASCARA,'AB')
print('m2 que alcanzan con',60-pp,'M directa a',round(D(b,5)/66.96/1e3),'mil/m2 =',round((60-pp)*1e6/(D(b,5)/66.96)),'; con parcela barata',round((60-pl)*1e6/(D(b,5)/66.96)),'; constructora 30 UF/m2+0',round((60-pp)*1e6/(30*UF)))
# ahorros
W1=sum(sum(ven[z]) for z in ven)
print('\nAHORROS directa: marco blanco vs negro',round(directa(W1*37000)/1e6,1),' radier 10 vs 15',round(directa(TOT*.05*1.03*u(4.7692))/1e6,1),' SIP160 sin lana',round(directa(op['b SIP 114 + tabiquillo 2x2 + lana 50 + YC']-op['c SIP 160 + YC, sin lana'])*191.61/1e6,1),' entramado',round(directa(op['b SIP 114 + tabiquillo 2x2 + lana 50 + YC']-op['d entramado pino 2x5/2x6 + lana 120 + OSB + YC'])*191.61/1e6,1),' galeria 5->3 ventanas',round(directa(8.42*(196000-op['b SIP 114 + tabiquillo 2x2 + lana 50 + YC']-piel))/1e6,1),' OSB LP País vs APA muro',round((58770-52513)*70/1e6,2),' emballetado +50% piel?',round(directa(tot({Z})*.5)/1e6,1),' ceramica->flotante gal/hall/coc',round(directa(44.3*(u(.7423)*1.1-u(.7426)*1.07))/1e6,2))
print('policarbonato en vez de vidrio en terraza 35 m2',round(directa(35.4*(vid-iva(55000)))/1e6,1),' vidrio entrada',round(directa(9.6*(ac+vid))/1e6,1))
# anexos al CSV
with open('cubicacion.csv','a',newline='',encoding='utf-8-sig') as fh:
    w=csv.writer(fh,delimiter=';'); w.writerow([]); w.writerow(['EXTERIORES (grueso)','','','','','','','','','','','Neto','Administración directa','Suma alzada'])
    for k,v in rows: w.writerow(['15 Exteriores',k]+['']*9+[round(v),round(directa(v)),round(alzada(v))])
    w.writerow(['EXTERIORES con IVA, millones','mínimo','probable','máximo']); [w.writerow([k,*[str(x).replace('.',',') for x in v]]) for k,v in EXT.items()]
    w.writerow(['PARCELA con IVA, millones','mínimo','probable','máximo']); [w.writerow([k,*[str(x).replace('.',',') for x in v]]) for k,v in PAR.items()]
