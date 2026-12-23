# comprueba las distribuciones propuestas: dentro del recinto, sin toparse, pasos y rutas
import medir as m
from medir import F,dist,corta,R,mu,H,MUROS,M
BS={'tina con base y faldon':(.10,.10,.90,1.92),'  tina 170x70':(.15,.15,.85,1.85),'ducha 120x80':(1.74,.10,2.54,1.30),'wc':(1.86,1.75,2.54,2.15),'vanitorio doble (2 de 80)':(.10,2.00,.58,3.60),'torre toallas':(.10,3.64,.50,4.12)}
B2={'ducha 120x80':(12.34,4.10,13.14,5.30),'vanitorio 120':(10.86,1.52,11.33,2.72),'wc':(10.86,3.02,11.54,3.42),'ropa blanca':(10.86,3.90,11.36,5.30)}
G={'1 closet entrada':(16.66,1.50,17.26,4.15),'2a vestidor cerro':(.10,4.26,2.54,4.84),'2b vestidor frente':(.10,6.26,2.54,6.84),'2c cajonera bajo ventana':(.10,4.90,.55,6.20),'3 despensa cocina':(21.49,2.24,21.94,3.54),'4 ropa blanca bano 2':B2['ropa blanca'],'5 armario exterior':(25.10,.15,25.80,2.45)}
LO={'ducha perro 80x80':(22.20,.10,23.00,.90),'meson lavadero':(23.05,.10,24.85,.70),'torre L+S':(24.10,.84,24.79,1.51),'congelador':(24.10,1.54,24.79,2.21),'despensa':(22.12,3.00,23.77,3.41),'cama perro':(22.10,2.22,22.85,2.95)}
def dentro(r,rec): a=R[rec][0]; return r[0]>=a[0]-1e-6 and r[1]>=a[1]-1e-6 and r[2]<=a[2]+1e-6 and r[3]<=a[3]+1e-6
def revisa(n,d,rec,puerta=None):
    it=[(k,v) for k,v in d.items() if not k.startswith('  ')]
    for k,v in d.items():
        if rec and not dentro(v,rec): print('  FUERA',n,k)
    for i,(k,v) in enumerate(it):
        for k2,v2 in it[i+1:]:
            if corta(v,v2): print('  CHOQUE',n,k,k2)
    if puerta:
        h=[x for x in H if x[1]==puerta][0]; print(' ',n,'giro puerta topa con',m.giro_libre(h,[{'tipo':k,'rect':v} for k,v in it]) or 'nada')
print('== BANO SUITE'); revisa('suite',BS,'bano-suite','Baño suite')
t,d,w,v=BS['tina con base y faldon'],BS['ducha 120x80'],BS['wc'],BS['vanitorio doble (2 de 80)']
print(' tina-ducha',F(d[0]-t[2]),'| wc eje->ducha',F((w[1]+w[3])/2-d[3]),'wc eje->jamba puerta',F(2.92-(w[1]+w[3])/2),'wc frente->vanitorio',F(w[0]-v[2]),'| vanitorio frente->muro',F(2.54-v[2]),'| tina->vanitorio',F(v[1]-t[3]),'| hoja abierta->vanitorio',F(1.68-v[2]),'| frente ducha (lado wc)->',F(w[1]-d[3]))
print(' ventana cerro 0,36-2,46: la mampara (x=1,74) cae dentro del vidrio; m2 hoy',F(2.1*.7),'propuesta 0,36-1,60:',F(1.24*.7))
print('== BANO 2'); revisa('b2',B2,'bano-2')
d,w,v,c=B2['ducha 120x80'],B2['wc'],B2['vanitorio 120'],B2['ropa blanca']
print(' vanitorio->muro',F(13.14-v[2]),'wc frente',F(13.14-w[2]),'wc eje->vanitorio',F((w[1]+w[3])/2-v[3]),'wc eje->ropa blanca',F(c[1]-(w[1]+w[3])/2),'ducha->ropa blanca',F(d[0]-c[2]),'puerta->ducha (fondo libre)',F(d[1]-1.42))
print(' ventana 11,40-12,60: la mampara (x=12,34) cae dentro; m2 hoy',F(1.2*.6),'propuesta 11,42-12,24:',F(.82*.6))
print(' area ducha dibujada',F(2.12*1.19),'-> propuesta',F(.8*1.2),'libera',F(2.12*1.19-.96))
print('== GUARDADO'); 
e=[h for h in H if h[1]=='Entrada'][0]; print(' puerta entrada barre closet:',m.giro_libre(e,[{'tipo':'closet','rect':G['1 closet entrada']}]) or 'nada')
print(' closet entrada->isla',F(18.36-17.26),'->refri',F(18.30-17.26),'| despensa cocina->isla',F(21.49-20.56),'->silla',F(4.42-3.54),'| vestidor entre frentes',F(6.26-4.84),'cajonera->abertura',F(2.54-.55),'| armario ext->quincho',F(26.8-25.8),'->puerta logia',F(2.56-2.45),'->fuego',F(27.8-25.8))
print('== LOGIA'); revisa('logia',LO,'logia','Logia'); print(' frente torre->muro',F(24.10-22.06),'cama perro->congelador',F(24.10-22.85),'meson->cama',F(2.22-.90))
# rutas con la propuesta
quitar=[q for q in mu if any(corta(q['rect'],R[r][0]) for r in('bano-suite','bano-2','logia','vestidor'))]
mur=[r for w in M['muros'] if w['id'] not in('t-bano-suite','t-vestidor-dorm') for r in m.rects_muro(w)]
mur+=[(2.54,-.06,2.66,2.92),(2.54,3.84,2.66,4.95),(2.54,6.15,2.66,6.96),(-.06,6.84,2.66,6.96)]
ex=[v for d in(BS,B2,LO) for k,v in d.items() if not k.startswith('  ')]+[v for k,v in G.items() if not k.startswith(('4','5'))]
g=m.grilla(ex,quitar,True,mur)
for n,a,b in(('entrada->galeria',(17.6,4.6),(15,.7)),('entrada->cocina',(17.6,4.6),(19.7,1.5)),('cocina->comedor por el lado de la despensa',(21.1,1.5),(20.9,3.75)),('cocina->logia',(20.9,1.5),(23.3,1.6)),('logia->puerta',(23.3,1.6),(24.2,2.75)),('paso->vestidor',(3.3,4.5),(1.6,5.55)),('paso->dormitorio',(3.3,4.5),(3.2,7.6)),('paso->vanitorio suite',(3.3,3.4),(1.2,2.9)),('puerta->entre tina y ducha',(1.2,2.9),(1.32,.7)),('bano 2 puerta->ducha',(12.5,2),(11.85,4.7))):
    print(' ruta',n,*m.ruta(g,a,b))
# TV del living
print('== TV LIVING: ventana del patio 6,12-8,82 -> 5,60-8,30; muro ciego',F(10.1-8.30),'(65\" mide 1,45; 75\" 1,66)'); print(' sofa girado [21,00 7,20 21,90 10,00]: ojo->pantalla',F(21.9-.45-18.55),'sofa->corredera',F(24.9-21.9),'silla->sofa',F(7.2-6.6))
# entretecho
T=lambda y:2.95+.12*y-.24-2.55-.12
print('== ENTRETECHO alto libre (con 12 cm de vigas de cielo) y=3,6:',F(T(3.6)),' y=5,2:',F(T(5.2)),' m3 sobre bano 2 y oficina (10,9-16,5):',F(5.6*1.6*(T(3.6)+T(5.2))/2),' a 1,5 m de la tapa (3,0 x 1,6):',F(3.0*1.6*(T(3.6)+T(5.2))/2))
